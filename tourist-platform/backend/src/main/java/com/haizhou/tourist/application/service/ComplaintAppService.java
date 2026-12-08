package com.haizhou.tourist.application.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.haizhou.tourist.domain.model.ComplaintCategory;
import com.haizhou.tourist.domain.model.HaizhouDistrict;
import com.haizhou.tourist.domain.policy.CaseNoGenerator;
import com.haizhou.tourist.domain.policy.JurisdictionPreviewPolicy;
import com.haizhou.tourist.domain.policy.WorkingDayCalculator;
import com.haizhou.tourist.domain.port.AiIntakeHook;
import com.haizhou.tourist.domain.port.PhoneCryptoPort;
import com.haizhou.tourist.infrastructure.persistence.entity.CaseEvaluationPO;
import com.haizhou.tourist.infrastructure.persistence.entity.CaseEvidencePO;
import com.haizhou.tourist.infrastructure.persistence.entity.CaseTimelinePO;
import com.haizhou.tourist.infrastructure.persistence.entity.ComplaintCasePO;
import com.haizhou.tourist.infrastructure.persistence.entity.MediationAgreementPO;
import com.haizhou.tourist.infrastructure.persistence.entity.SysHolidayPO;
import com.haizhou.tourist.infrastructure.persistence.mapper.CaseEvaluationMapper;
import com.haizhou.tourist.infrastructure.persistence.mapper.CaseEvidenceMapper;
import com.haizhou.tourist.infrastructure.persistence.mapper.CaseTimelineMapper;
import com.haizhou.tourist.infrastructure.persistence.mapper.ComplaintCaseMapper;
import com.haizhou.tourist.infrastructure.persistence.mapper.MediationAgreementMapper;
import com.haizhou.tourist.infrastructure.persistence.mapper.SysHolidayMapper;
import com.haizhou.tourist.interfaces.advice.BizException;
import com.haizhou.tourist.interfaces.assembler.ComplaintAssembler;
import com.haizhou.tourist.interfaces.dto.CreateComplaintReq;
import com.haizhou.tourist.interfaces.vo.ComplaintDetailVO;
import com.haizhou.tourist.interfaces.vo.ComplaintSummaryVO;
import com.haizhou.tourist.interfaces.vo.DepartmentPreviewVO;
import com.haizhou.tourist.interfaces.vo.EvidenceVO;
import com.haizhou.tourist.interfaces.vo.PageResult;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Base64;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ComplaintAppService {

  private static final DateTimeFormatter TS_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");

  private final ComplaintCaseMapper caseMapper;
  private final CaseEvidenceMapper evidenceMapper;
  private final CaseTimelineMapper timelineMapper;
  private final MediationAgreementMapper mediationMapper;
  private final CaseEvaluationMapper evaluationMapper;
  private final SysHolidayMapper holidayMapper;
  private final JurisdictionPreviewPolicy jurisdictionPreviewPolicy;
  private final CaseNoGenerator caseNoGenerator;
  private final WorkingDayCalculator workingDayCalculator;
  private final PhoneCryptoPort phoneCryptoPort;
  private final AiIntakeHook aiIntakeHook;
  private final ComplaintAssembler assembler;
  private final boolean demoEnabled;
  private final String enterpriseTokenSecret;

  public ComplaintAppService(
      ComplaintCaseMapper caseMapper,
      CaseEvidenceMapper evidenceMapper,
      CaseTimelineMapper timelineMapper,
      MediationAgreementMapper mediationMapper,
      CaseEvaluationMapper evaluationMapper,
      SysHolidayMapper holidayMapper,
      JurisdictionPreviewPolicy jurisdictionPreviewPolicy,
      CaseNoGenerator caseNoGenerator,
      WorkingDayCalculator workingDayCalculator,
      PhoneCryptoPort phoneCryptoPort,
      AiIntakeHook aiIntakeHook,
      ComplaintAssembler assembler,
      @Value("${haizhou.demo.enabled:false}") boolean demoEnabled,
      @Value("${haizhou.security.enterprise-token-secret}") String enterpriseTokenSecret) {
    this.caseMapper = caseMapper;
    this.evidenceMapper = evidenceMapper;
    this.timelineMapper = timelineMapper;
    this.mediationMapper = mediationMapper;
    this.evaluationMapper = evaluationMapper;
    this.holidayMapper = holidayMapper;
    this.jurisdictionPreviewPolicy = jurisdictionPreviewPolicy;
    this.caseNoGenerator = caseNoGenerator;
    this.workingDayCalculator = workingDayCalculator;
    this.phoneCryptoPort = phoneCryptoPort;
    this.aiIntakeHook = aiIntakeHook;
    this.assembler = assembler;
    this.demoEnabled = demoEnabled;
    this.enterpriseTokenSecret = enterpriseTokenSecret;
  }

  public DepartmentPreviewVO previewDepartment(String districtLabel) {
    HaizhouDistrict district = HaizhouDistrict.fromLabel(districtLabel);
    var preview = jurisdictionPreviewPolicy.resolveDepartment(district);
    return new DepartmentPreviewVO(
        preview.district(),
        preview.departmentName(),
        preview.departmentReason(),
        preview.departmentPhone());
  }

  @Transactional
  public ComplaintDetailVO createComplaint(CreateComplaintReq req) {
    if (!Boolean.TRUE.equals(req.consentChecked())
        || req.description() == null
        || req.description().isBlank()) {
      throw new BizException("T-4002", 400, "请勾选隐私授权声明并填写投诉事实描述");
    }
    if (!ComplaintCategory.isValid(req.category())) {
      throw new BizException("T-4001", 400, "不支持的投诉类型: " + req.category());
    }

    HaizhouDistrict district = HaizhouDistrict.fromLabel(req.district());
    var dept = jurisdictionPreviewPolicy.resolveDepartment(district);
    LocalDateTime now = LocalDateTime.now();

    // V1 reserved AI hook (returns Optional.empty())
    aiIntakeHook.extractFromNarrative(req.description());

    String caseNo = generateUniqueCaseNo(now);
    String title =
        (req.title() != null && !req.title().isBlank())
            ? req.title().trim()
            : req.category().trim() + "消费服务纠纷";
    String respondent =
        (req.respondentName() != null && !req.respondentName().isBlank())
            ? req.respondentName().trim()
            : district.getLabel() + "涉事经营单位";
    String demands =
        (req.demands() != null && !req.demands().isBlank())
            ? req.demands().trim()
            : "希望文旅部门协助调解并妥善处理。";
    BigDecimal claimAmount = req.claimAmount() == null ? BigDecimal.ZERO : req.claimAmount();
    LocalDate incidentDate = parseIncidentDate(req.incidentDate(), now.toLocalDate());

    ComplaintCasePO po = new ComplaintCasePO();
    po.setCaseNo(caseNo);
    po.setTitle(title);
    po.setCategory(req.category().trim());
    po.setStatus("待受理");
    po.setDistrict(district.getLabel());
    po.setDepartmentName(dept.departmentName());
    po.setDepartmentReason(dept.departmentReason());
    po.setDepartmentPhone(dept.departmentPhone());
    po.setRespondentName(respondent);
    po.setRespondentType("涉旅经营企业");
    po.setRespondentAddress("海州市" + district.getLabel() + "（受理后由承办部门进一步核验登记地址）");
    po.setIncidentDate(incidentDate);
    po.setClaimAmount(claimAmount);
    String desc = req.description().trim();
    po.setSummary(desc.length() > 280 ? desc.substring(0, 280) : desc);
    po.setDescription(desc);
    po.setDemands(demands);
    po.setComplainantName(req.complainantName().trim());
    po.setComplainantPhoneEnc(phoneCryptoPort.encrypt(req.complainantPhone()));
    po.setComplainantPhoneMasked(phoneCryptoPort.mask(req.complainantPhone()));
    po.setComplainantPhoneHash(phoneCryptoPort.hash(req.complainantPhone()));
    LocalDateTime acceptanceDueAt = calculateAcceptanceDueAt(now);
    int remainingHours = (int) Math.max(1L, Duration.between(now, acceptanceDueAt).toHours());
    po.setAssigneeName("待分派");
    po.setUrgency("normal");
    po.setTimeText("剩余 2 工作日");
    po.setRemainingHours(remainingHours);
    po.setDeadlineDueAt(acceptanceDueAt);
    po.setEnterpriseToken(signEnterpriseToken(caseNo));
    caseMapper.insert(po);

    if (req.evidences() != null) {
      for (EvidenceVO ev : req.evidences()) {
        CaseEvidencePO evPo = new CaseEvidencePO();
        evPo.setEvidenceUid(
            (ev.id() != null && !ev.id().isBlank())
                ? ev.id()
                : "ev-" + UUID.randomUUID().toString().replace("-", "").substring(0, 10));
        evPo.setCaseId(po.getId());
        evPo.setSourceSide("TOURIST");
        evPo.setTitle(ev.title() == null ? "举证材料" : ev.title());
        evPo.setKind(ev.kind() == null ? "photo" : ev.kind());
        evPo.setTypeLabel("游客举证");
        evPo.setSummary(ev.summary() == null ? "" : ev.summary());
        evPo.setStorageKey(ev.storageKey());
        evPo.setSizeLabel(ev.sizeLabel() == null ? "1.0 MB" : ev.sizeLabel());
        evPo.setCapturedAt(ev.capturedAt() == null ? now.format(TS_FMT) : ev.capturedAt());
        evidenceMapper.insert(evPo);
      }
    }

    CaseTimelinePO tl = new CaseTimelinePO();
    tl.setTimelineUid("tl-" + UUID.randomUUID().toString().replace("-", "").substring(0, 10));
    tl.setCaseId(po.getId());
    tl.setEventTime(now);
    tl.setActor(po.getComplainantName());
    tl.setActorRole("游客");
    tl.setActorType("tourist");
    tl.setAction("已提交投诉，等待受理审查");
    tl.setDetail("材料已发送至" + dept.departmentName() + "，预计 2 个工作日内告知受理结果。");
    tl.setVisibility("PUBLIC");
    tl.setIsSystem(0);
    timelineMapper.insert(tl);

    return getComplaintDetail(caseNo);
  }

  public PageResult<ComplaintSummaryVO> listComplaints(
      String keyword, String phone, String status, long page, long size) {
    LambdaQueryWrapper<ComplaintCasePO> wrapper = new LambdaQueryWrapper<>();
    if (status != null && !status.isBlank() && !"全部".equals(status.trim())) {
      wrapper.eq(ComplaintCasePO::getStatus, status.trim());
    }
    if (phone != null && !phone.isBlank()) {
      String digits = phone.replaceAll("\\D", "");
      if (!digits.isEmpty()) {
        wrapper.eq(ComplaintCasePO::getComplainantPhoneHash, phoneCryptoPort.hash(digits));
      }
    }
    if (keyword != null && !keyword.isBlank()) {
      String kw = keyword.trim();
      wrapper.and(
          w ->
              w.like(ComplaintCasePO::getCaseNo, kw)
                  .or()
                  .like(ComplaintCasePO::getTitle, kw)
                  .or()
                  .like(ComplaintCasePO::getRespondentName, kw)
                  .or()
                  .like(ComplaintCasePO::getDistrict, kw)
                  .or()
                  .like(ComplaintCasePO::getCategory, kw));
    }
    wrapper.orderByDesc(ComplaintCasePO::getUpdatedAt).orderByDesc(ComplaintCasePO::getId);
    Page<ComplaintCasePO> mpPage = new Page<>(Math.max(1, page), Math.min(50, Math.max(1, size)));
    Page<ComplaintCasePO> result = caseMapper.selectPage(mpPage, wrapper);
    List<ComplaintSummaryVO> items =
        result.getRecords().stream().map(assembler::toSummaryVO).toList();
    return new PageResult<>(items, result.getTotal(), result.getCurrent(), result.getSize());
  }

  public ComplaintDetailVO getComplaintDetail(String caseNo) {
    ComplaintCasePO po = findByCaseNoOrThrow(caseNo);
    List<CaseEvidencePO> evidences =
        evidenceMapper.selectList(
            new LambdaQueryWrapper<CaseEvidencePO>()
                .eq(CaseEvidencePO::getCaseId, po.getId())
                .orderByAsc(CaseEvidencePO::getId));
    List<CaseTimelinePO> timeline =
        timelineMapper.selectList(
            new LambdaQueryWrapper<CaseTimelinePO>()
                .eq(CaseTimelinePO::getCaseId, po.getId())
                .in(CaseTimelinePO::getVisibility, List.of("PUBLIC", "TOURIST"))
                .orderByDesc(CaseTimelinePO::getEventTime)
                .orderByDesc(CaseTimelinePO::getId));
    MediationAgreementPO mediation =
        mediationMapper.selectOne(
            new LambdaQueryWrapper<MediationAgreementPO>()
                .eq(MediationAgreementPO::getCaseId, po.getId()));
    CaseEvaluationPO evaluation =
        evaluationMapper.selectOne(
            new LambdaQueryWrapper<CaseEvaluationPO>().eq(CaseEvaluationPO::getCaseId, po.getId()));
    return assembler.toDetailVO(po, evidences, timeline, mediation, evaluation);
  }

  ComplaintCasePO findByCaseNoOrThrow(String caseNo) {
    ComplaintCasePO po =
        caseMapper.selectOne(
            new LambdaQueryWrapper<ComplaintCasePO>().eq(ComplaintCasePO::getCaseNo, caseNo));
    if (po == null) {
      throw new BizException("T-4041", 404, "投诉编号不存在：" + caseNo);
    }
    return po;
  }

  private String generateUniqueCaseNo(LocalDateTime now) {
    for (int i = 0; i < 8; i++) {
      String candidate = caseNoGenerator.nextCaseNo(now);
      Long count =
          caseMapper.selectCount(
              new LambdaQueryWrapper<ComplaintCasePO>().eq(ComplaintCasePO::getCaseNo, candidate));
      if (count == 0) {
        return candidate;
      }
    }
    return "HZ-" + UUID.randomUUID().toString().replace("-", "").substring(0, 10).toUpperCase();
  }

  private LocalDateTime calculateAcceptanceDueAt(LocalDateTime submittedAt) {
    List<SysHolidayPO> rows = holidayMapper.selectList(null);
    Set<LocalDate> holidays = new HashSet<>();
    Set<LocalDate> workdays = new HashSet<>();
    for (SysHolidayPO row : rows) {
      if ("HOLIDAY".equalsIgnoreCase(row.getDayType())) {
        holidays.add(row.getHolidayDate());
      } else if ("WORKDAY".equalsIgnoreCase(row.getDayType())) {
        workdays.add(row.getHolidayDate());
      }
    }
    return workingDayCalculator.addWorkingDays(submittedAt, 2, holidays, workdays);
  }

  private LocalDate parseIncidentDate(String raw, LocalDate fallback) {
    if (raw == null || raw.isBlank()) {
      return fallback;
    }
    try {
      return LocalDate.parse(raw.trim());
    } catch (Exception ex) {
      return fallback;
    }
  }

  private String signEnterpriseToken(String caseNo) {
    if (demoEnabled) {
      return "demo-" + caseNo;
    }
    try {
      Mac mac = Mac.getInstance("HmacSHA256");
      mac.init(
          new SecretKeySpec(enterpriseTokenSecret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
      byte[] raw = mac.doFinal(caseNo.getBytes(StandardCharsets.UTF_8));
      String sig = Base64.getUrlEncoder().withoutPadding().encodeToString(raw).substring(0, 16);
      return "hz-" + caseNo + "-" + sig;
    } catch (Exception ex) {
      throw new IllegalStateException("签发企业协查令牌失败", ex);
    }
  }
}
