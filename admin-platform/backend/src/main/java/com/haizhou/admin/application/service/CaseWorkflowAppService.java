package com.haizhou.admin.application.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.haizhou.admin.application.audit.AuditLog;
import com.haizhou.admin.application.event.CaseAcceptedEvent;
import com.haizhou.admin.application.event.CaseTransitionedEvent;
import com.haizhou.admin.domain.exception.DomainRuleException;
import com.haizhou.admin.domain.jurisdiction.JurisdictionRuleEngine;
import com.haizhou.admin.domain.model.CaseStatus;
import com.haizhou.admin.domain.model.District;
import com.haizhou.admin.domain.model.UserRole;
import com.haizhou.admin.domain.port.AiExtensionPort;
import com.haizhou.admin.domain.port.PhoneCryptoPort;
import com.haizhou.admin.domain.sla.CaseSlaEngine;
import com.haizhou.admin.domain.sla.SlaEvaluation;
import com.haizhou.admin.domain.statemachine.CaseStateMachine;
import com.haizhou.admin.infrastructure.doc.MediationPdfGenerator;
import com.haizhou.admin.infrastructure.doc.MediationPdfGenerator.MediationPdfModel;
import com.haizhou.admin.infrastructure.persistence.entity.CaseEvidencePO;
import com.haizhou.admin.infrastructure.persistence.entity.CaseTimelinePO;
import com.haizhou.admin.infrastructure.persistence.entity.ComplaintCasePO;
import com.haizhou.admin.infrastructure.persistence.entity.MediationAgreementPO;
import com.haizhou.admin.infrastructure.persistence.mapper.CaseEvidenceMapper;
import com.haizhou.admin.infrastructure.persistence.mapper.CaseTimelineMapper;
import com.haizhou.admin.infrastructure.persistence.mapper.ComplaintCaseMapper;
import com.haizhou.admin.infrastructure.persistence.mapper.MediationAgreementMapper;
import com.haizhou.admin.infrastructure.security.AdminPrincipal;
import com.haizhou.admin.interfaces.advice.BizException;
import com.haizhou.admin.interfaces.assembler.CaseAssembler;
import com.haizhou.admin.interfaces.dto.AcceptAssignReq;
import com.haizhou.admin.interfaces.dto.AiDecisionReq;
import com.haizhou.admin.interfaces.dto.ClockPauseReq;
import com.haizhou.admin.interfaces.dto.MediationUpdateReq;
import com.haizhou.admin.interfaces.dto.RemarkReq;
import com.haizhou.admin.interfaces.dto.TransitionReq;
import com.haizhou.admin.interfaces.vo.AssistRecommendationVO;
import com.haizhou.admin.interfaces.vo.CaseDetailVO;
import com.haizhou.admin.interfaces.vo.CaseListItemVO;
import com.haizhou.admin.interfaces.vo.PageResult;
import com.haizhou.admin.interfaces.vo.RevealPhoneVO;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.UUID;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CaseWorkflowAppService {

  private static final DateTimeFormatter TS_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");

  private final ComplaintCaseMapper caseMapper;
  private final CaseEvidenceMapper evidenceMapper;
  private final CaseTimelineMapper timelineMapper;
  private final MediationAgreementMapper mediationMapper;
  private final CaseStateMachine stateMachine;
  private final CaseSlaEngine slaEngine;
  private final JurisdictionRuleEngine jurisdictionRuleEngine;
  private final PhoneCryptoPort phoneCryptoPort;
  private final AiExtensionPort aiExtensionPort;
  private final CaseAssembler caseAssembler;
  private final MediationPdfGenerator pdfGenerator;
  private final ApplicationEventPublisher eventPublisher;
  private final ObjectMapper objectMapper;

  public CaseWorkflowAppService(
      ComplaintCaseMapper caseMapper,
      CaseEvidenceMapper evidenceMapper,
      CaseTimelineMapper timelineMapper,
      MediationAgreementMapper mediationMapper,
      CaseStateMachine stateMachine,
      CaseSlaEngine slaEngine,
      JurisdictionRuleEngine jurisdictionRuleEngine,
      PhoneCryptoPort phoneCryptoPort,
      AiExtensionPort aiExtensionPort,
      CaseAssembler caseAssembler,
      MediationPdfGenerator pdfGenerator,
      ApplicationEventPublisher eventPublisher,
      ObjectMapper objectMapper) {
    this.caseMapper = caseMapper;
    this.evidenceMapper = evidenceMapper;
    this.timelineMapper = timelineMapper;
    this.mediationMapper = mediationMapper;
    this.stateMachine = stateMachine;
    this.slaEngine = slaEngine;
    this.jurisdictionRuleEngine = jurisdictionRuleEngine;
    this.phoneCryptoPort = phoneCryptoPort;
    this.aiExtensionPort = aiExtensionPort;
    this.caseAssembler = caseAssembler;
    this.pdfGenerator = pdfGenerator;
    this.eventPublisher = eventPublisher;
    this.objectMapper = objectMapper;
  }

  public PageResult<CaseListItemVO> listCases(
      String status,
      String urgency,
      List<String> districts,
      List<String> categories,
      String query,
      long page,
      long size) {
    LambdaQueryWrapper<ComplaintCasePO> wrapper =
        buildListWrapper(status, urgency, districts, categories, query);
    Page<ComplaintCasePO> mpPage = new Page<>(Math.max(1, page), Math.min(100, Math.max(1, size)));
    Page<ComplaintCasePO> result = caseMapper.selectPage(mpPage, wrapper);
    List<CaseListItemVO> items =
        result.getRecords().stream().map(caseAssembler::toListItem).toList();
    return new PageResult<>(items, result.getTotal(), result.getCurrent(), result.getSize());
  }

  public List<ComplaintCasePO> listAllByFilter(String district) {
    LambdaQueryWrapper<ComplaintCasePO> wrapper = new LambdaQueryWrapper<>();
    if (district != null && !district.isBlank()) {
      wrapper.eq(ComplaintCasePO::getDistrict, district.trim());
    }
    wrapper.orderByAsc(ComplaintCasePO::getRemainingHours);
    return caseMapper.selectList(wrapper);
  }

  public CaseDetailVO getCaseDetail(String caseIdOrNo) {
    ComplaintCasePO po = findCaseOrThrow(caseIdOrNo);
    List<CaseEvidencePO> evidences =
        evidenceMapper.selectList(
            new LambdaQueryWrapper<CaseEvidencePO>()
                .eq(CaseEvidencePO::getCaseId, po.getId())
                .orderByAsc(CaseEvidencePO::getId));
    List<CaseTimelinePO> timeline =
        timelineMapper.selectList(
            new LambdaQueryWrapper<CaseTimelinePO>()
                .eq(CaseTimelinePO::getCaseId, po.getId())
                .orderByAsc(CaseTimelinePO::getEventTime)
                .orderByAsc(CaseTimelinePO::getId));
    MediationAgreementPO mediation =
        mediationMapper.selectOne(
            new LambdaQueryWrapper<MediationAgreementPO>()
                .eq(MediationAgreementPO::getCaseId, po.getId()));
    if ((po.getAiExtJson() == null || po.getAiExtJson().isBlank())) {
      aiExtensionPort
          .evaluateAssistRecommendation(po.getCaseNo(), po.getTitle(), po.getDescription())
          .ifPresent(po::setAiExtJson);
    }
    return caseAssembler.toDetailVO(po, evidences, timeline, mediation);
  }

  @AuditLog(actionType = "REVEAL_PHONE", detail = "查阅投诉人明文手机号")
  @Transactional
  public RevealPhoneVO revealPhone(String caseIdOrNo, AdminPrincipal principal) {
    if (principal.role().isReadOnlyLeader()) {
      throw new DomainRuleException("A-4031", 403, "督办领导无权解密查看投诉人明文手机号");
    }
    ComplaintCasePO po = findCaseOrThrow(caseIdOrNo);
    String plainPhone = phoneCryptoPort.decrypt(po.getComplainantPhoneEnc());
    return new RevealPhoneVO(
        po.getCaseNo(), po.getComplainantName(), plainPhone, LocalDateTime.now().format(TS_FMT));
  }

  @AuditLog(actionType = "ACCEPT_ASSIGN", detail = "核定管辖并确认受理分派")
  @Transactional
  public CaseDetailVO acceptAndAssign(
      String caseIdOrNo, AcceptAssignReq req, AdminPrincipal principal) {
    ComplaintCasePO po = findCaseOrThrow(caseIdOrNo);
    CaseStatus currentStatus = CaseStatus.fromLabel(po.getStatus());
    stateMachine.assertCanTransition(
        currentStatus, CaseStatus.IN_PROGRESS, principal.role(), "确认受理并分派");

    District district = District.fromLabel(req.district());
    LocalDateTime now = LocalDateTime.now();
    LocalDateTime dueAt = slaEngine.calculateDispositionDeadline(now);
    SlaEvaluation sla =
        slaEngine.evaluate(CaseStatus.IN_PROGRESS, po.getCategory(), dueAt, false, null, now);

    po.setStatus(CaseStatus.IN_PROGRESS.getLabel());
    po.setDistrict(district.getLabel());
    po.setDepartmentName(jurisdictionRuleEngine.resolveDepartmentName(district));
    po.setDepartmentPhone(jurisdictionRuleEngine.resolveDepartmentPhone(district));
    po.setAssigneeName(req.assignee().trim());
    po.setDeadlineDueAt(dueAt);
    po.setUrgency(sla.urgency().getCode());
    po.setRemainingHours(sla.remainingHours());
    po.setTimeText(sla.timeText());
    po.setVersion(req.version());
    updateWithVersionCheck(po);

    appendTimeline(
        po.getId(),
        principal.operatorName(),
        principal.role().getLabel(),
        "department",
        "确认受理并分派",
        "核定管辖地为 " + district.getLabel() + "，分派承办员：" + req.assignee().trim() + "，启动 60 日办结计时。",
        "PUBLIC",
        false);
    ensureMediationDraftExists(po);
    eventPublisher.publishEvent(
        new CaseAcceptedEvent(po.getCaseNo(), district.getLabel(), req.assignee().trim()));
    return getCaseDetail(po.getCaseNo());
  }

  @AuditLog(actionType = "STATE_TRANSITION", detail = "执行案件状态流转")
  @Transactional
  public CaseDetailVO transition(String caseIdOrNo, TransitionReq req, AdminPrincipal principal) {
    ComplaintCasePO po = findCaseOrThrow(caseIdOrNo);
    CaseStatus from = CaseStatus.fromLabel(po.getStatus());
    CaseStatus to = CaseStatus.fromLabel(req.nextStatus());
    stateMachine.assertCanTransition(from, to, principal.role(), req.reason());

    LocalDateTime now = LocalDateTime.now();
    po.setStatus(to.getLabel());
    if (to == CaseStatus.CLOSED) {
      po.setTimeText("按期办结");
      po.setUrgency("normal");
      po.setRemainingHours(0);
      po.setClockPaused(0);
      po.setClockPausedAt(null);
      po.setClockPauseReason(null);
    } else if (to == CaseStatus.TRANSFERRED) {
      po.setTimeText("已移送执法");
      po.setUrgency("normal");
      po.setRemainingHours(0);
      po.setClockPaused(0);
      po.setClockPausedAt(null);
      po.setClockPauseReason(null);
      po.setTransferNote(req.reason());
    } else if (to == CaseStatus.IN_MEDIATION) {
      SlaEvaluation eval =
          slaEngine.evaluate(
              to,
              po.getCategory(),
              po.getDeadlineDueAt(),
              Integer.valueOf(1).equals(po.getClockPaused()),
              po.getClockPausedAt(),
              now);
      po.setUrgency(eval.urgency().getCode());
      po.setRemainingHours(eval.remainingHours());
      po.setTimeText(eval.timeText());
    }
    po.setVersion(req.version());
    updateWithVersionCheck(po);

    updateMediationStatusOnTransition(po, req.actionLabel(), to);

    String detail =
        (req.reason() != null && !req.reason().isBlank())
            ? req.reason().trim()
            : "案件流转至" + to.getLabel();
    appendTimeline(
        po.getId(),
        principal.operatorName(),
        principal.role().getLabel(),
        "department",
        req.actionLabel().trim(),
        detail,
        "PUBLIC",
        false);
    eventPublisher.publishEvent(
        new CaseTransitionedEvent(po.getCaseNo(), from.getLabel(), to.getLabel()));
    return getCaseDetail(po.getCaseNo());
  }

  @AuditLog(actionType = "CLOCK_TOGGLE_PAUSE", detail = "中止或恢复 60 日办结计时")
  @Transactional
  public CaseDetailVO toggleClockPause(
      String caseIdOrNo, ClockPauseReq req, AdminPrincipal principal) {
    if (principal.role() != UserRole.HANDLER && principal.role() != UserRole.ADMIN) {
      throw new DomainRuleException("A-4031", 403, "仅承办员或系统管理员可操作办结计时中止与恢复");
    }
    ComplaintCasePO po = findCaseOrThrow(caseIdOrNo);
    CaseStatus status = CaseStatus.fromLabel(po.getStatus());
    if (status == CaseStatus.PENDING_ACCEPT || status.isTerminal()) {
      throw new DomainRuleException("A-4092", 409, "仅办理中或调解中案件支持中止/恢复 60 日办结计时");
    }

    LocalDateTime now = LocalDateTime.now();
    boolean currentlyPaused = Integer.valueOf(1).equals(po.getClockPaused());
    String action;
    String detail;

    if (!currentlyPaused) {
      String reason =
          (req.reason() == null || req.reason().isBlank()) ? "需第三方鉴定检测" : req.reason().trim();
      po.setClockPaused(1);
      po.setClockPausedAt(now);
      po.setClockPauseReason(reason);
      po.setTimeText("计时已中止");
      action = "中止办结计时";
      detail = "依据《旅游投诉处理办法》中止 60 日办结计时：" + reason;
    } else {
      long existingPaused = po.getPausedTotalSeconds() == null ? 0L : po.getPausedTotalSeconds();
      CaseSlaEngine.ResumeClockResult resumed =
          slaEngine.resumeClock(po.getDeadlineDueAt(), po.getClockPausedAt(), now, existingPaused);
      po.setClockPaused(0);
      po.setClockPausedAt(null);
      po.setClockPauseReason(null);
      po.setDeadlineDueAt(resumed.extendedDueAt());
      po.setPausedTotalSeconds(resumed.totalPausedSeconds());
      SlaEvaluation eval =
          slaEngine.evaluate(status, po.getCategory(), resumed.extendedDueAt(), false, null, now);
      po.setUrgency(eval.urgency().getCode());
      po.setRemainingHours(eval.remainingHours());
      po.setTimeText(eval.timeText());
      action = "恢复办结计时";
      detail = "鉴定检测完成，恢复 60 日办结倒计时（顺延 " + resumed.addedPausedSeconds() + " 秒）。";
    }
    po.setVersion(req.version());
    updateWithVersionCheck(po);

    appendTimeline(
        po.getId(),
        principal.operatorName(),
        principal.role().getLabel(),
        "department",
        action,
        detail,
        "PUBLIC",
        false);
    return getCaseDetail(po.getCaseNo());
  }

  @Transactional
  public CaseDetailVO addTimelineNote(String caseIdOrNo, RemarkReq req, AdminPrincipal principal) {
    ComplaintCasePO po = findCaseOrThrow(caseIdOrNo);
    String visibility =
        (req.visibility() == null || req.visibility().isBlank())
            ? "PUBLIC"
            : req.visibility().trim().toUpperCase();
    appendTimeline(
        po.getId(),
        principal.operatorName(),
        principal.role().getLabel(),
        "department",
        req.action().trim(),
        req.detail().trim(),
        visibility,
        false);
    return getCaseDetail(po.getCaseNo());
  }

  @AuditLog(actionType = "MEDIATION_UPDATE", detail = "修订调解协议书金额或条款")
  @Transactional
  public CaseDetailVO updateMediation(
      String caseIdOrNo, MediationUpdateReq req, AdminPrincipal principal) {
    if (principal.role() != UserRole.HANDLER && principal.role() != UserRole.ADMIN) {
      throw new DomainRuleException("A-4031", 403, "仅承办员或系统管理员可修订调解协议书");
    }
    ComplaintCasePO po = findCaseOrThrow(caseIdOrNo);
    MediationAgreementPO mediation =
        mediationMapper.selectOne(
            new LambdaQueryWrapper<MediationAgreementPO>()
                .eq(MediationAgreementPO::getCaseId, po.getId()));
    if (mediation == null) {
      mediation = ensureMediationDraftExists(po);
    }
    if ("已达成".equals(mediation.getSignedStatus()) || "已终止".equals(mediation.getSignedStatus())) {
      throw new DomainRuleException("A-4092", 409, "已签署或已终止的调解协议书不可修改");
    }
    mediation.setRefundAmount(req.refundAmount());
    if (req.terms() != null && !req.terms().isEmpty()) {
      try {
        mediation.setTermsJson(objectMapper.writeValueAsString(req.terms()));
      } catch (Exception ex) {
        throw new IllegalStateException("序列化调解条款失败", ex);
      }
    }
    mediation.setVersion(req.version());
    if (mediationMapper.updateById(mediation) == 0) {
      throw new OptimisticLockingFailureException("调解协议书版本冲突");
    }
    return getCaseDetail(po.getCaseNo());
  }

  public byte[] renderMediationPdf(String caseIdOrNo) {
    ComplaintCasePO po = findCaseOrThrow(caseIdOrNo);
    MediationAgreementPO mediation =
        mediationMapper.selectOne(
            new LambdaQueryWrapper<MediationAgreementPO>()
                .eq(MediationAgreementPO::getCaseId, po.getId()));
    if (mediation == null) {
      mediation = ensureMediationDraftExists(po);
    }
    List<String> terms = caseAssembler.parseStringList(mediation.getTermsJson());
    String signedAt =
        mediation.getTouristSignedAt() == null
            ? null
            : mediation.getTouristSignedAt().format(TS_FMT);
    MediationPdfModel model =
        new MediationPdfModel(
            mediation.getDocNo(),
            po.getCaseNo(),
            mediation.getCreatedAt() == null
                ? LocalDateTime.now().toLocalDate().toString()
                : mediation.getCreatedAt().toLocalDate().toString(),
            mediation.getComplainantName(),
            mediation.getRespondentName(),
            mediation.getDisputeSummary(),
            terms,
            mediation.getRefundAmount(),
            mediation.getSignedStatus(),
            signedAt);
    return pdfGenerator.generate(model);
  }

  @Transactional
  public CaseDetailVO recordAiDecision(
      String caseIdOrNo, AiDecisionReq req, AdminPrincipal principal) {
    if (principal.role().isReadOnlyLeader()) {
      throw new DomainRuleException("A-4031", 403, "督办领导无权修改辅助决策状态");
    }
    ComplaintCasePO po = findCaseOrThrow(caseIdOrNo);
    AssistRecommendationVO current = caseAssembler.parseAssist(po.getAiExtJson(), po);
    AssistRecommendationVO updated =
        new AssistRecommendationVO(
            current.confidenceLabel(),
            current.suggestedDistrict(),
            current.jurisdictionBasis(),
            current.categoryTag(),
            current.summaryPoints(),
            current.lawRefs(),
            current.draftNotice(),
            req.decision(),
            req.modifiedNote() != null ? req.modifiedNote() : current.modifiedNote());
    try {
      po.setAiExtJson(objectMapper.writeValueAsString(updated));
    } catch (Exception ex) {
      throw new IllegalStateException("序列化 AI 扩展字段失败", ex);
    }
    updateWithVersionCheck(po);

    String actionTitle =
        switch (req.decision()) {
          case "accept" -> "采纳系统辅助参考";
          case "modify" -> "修改并确认辅助建议";
          default -> "忽略系统辅助建议";
        };
    String detail =
        ("modify".equals(req.decision()) && req.modifiedNote() != null)
            ? "人工调整意见：" + req.modifiedNote()
            : ("accept".equals(req.decision())
                ? "人工确认采纳建议管辖（"
                    + updated.suggestedDistrict()
                    + "）与分类标签（"
                    + updated.categoryTag()
                    + "）。"
                : "人工判定按实际核查情况独立办理，已忽略系统参考建议。");
    appendTimeline(
        po.getId(),
        principal.operatorName(),
        principal.role().getLabel(),
        "department",
        actionTitle,
        detail,
        "INTERNAL",
        false);
    return getCaseDetail(po.getCaseNo());
  }

  private ComplaintCasePO findCaseOrThrow(String caseIdOrNo) {
    ComplaintCasePO po =
        caseMapper.selectOne(
            new LambdaQueryWrapper<ComplaintCasePO>().eq(ComplaintCasePO::getCaseNo, caseIdOrNo));
    if (po == null && caseIdOrNo != null && caseIdOrNo.chars().allMatch(Character::isDigit)) {
      po = caseMapper.selectById(Long.parseLong(caseIdOrNo));
    }
    if (po == null) {
      throw new BizException("A-4041", 404, "未找到对应案件：" + caseIdOrNo);
    }
    return po;
  }

  private void updateWithVersionCheck(ComplaintCasePO po) {
    int rows = caseMapper.updateById(po);
    if (rows == 0) {
      throw new OptimisticLockingFailureException("他人已更新本案");
    }
  }

  private void updateMediationStatusOnTransition(
      ComplaintCasePO po, String actionLabel, CaseStatus to) {
    MediationAgreementPO mediation =
        mediationMapper.selectOne(
            new LambdaQueryWrapper<MediationAgreementPO>()
                .eq(MediationAgreementPO::getCaseId, po.getId()));
    if (mediation == null) {
      return;
    }
    if (to == CaseStatus.CLOSED) {
      mediation.setSignedStatus(
          actionLabel != null && actionLabel.contains("不予受理") ? "已终止" : "已达成");
      mediationMapper.updateById(mediation);
    } else if (to == CaseStatus.TRANSFERRED) {
      mediation.setSignedStatus("已终止");
      mediationMapper.updateById(mediation);
    }
  }

  private MediationAgreementPO ensureMediationDraftExists(ComplaintCasePO po) {
    MediationAgreementPO existing =
        mediationMapper.selectOne(
            new LambdaQueryWrapper<MediationAgreementPO>()
                .eq(MediationAgreementPO::getCaseId, po.getId()));
    if (existing != null) {
      return existing;
    }
    MediationAgreementPO created = new MediationAgreementPO();
    created.setCaseId(po.getId());
    created.setDocNo(resolveUniqueMediationDocNo(po.getCaseNo()));
    created.setComplainantName(po.getComplainantName());
    created.setRespondentName(po.getRespondentName());
    created.setDisputeSummary(po.getSummary());
    try {
      created.setTermsJson(
          objectMapper.writeValueAsString(
              List.of(
                  "被投诉方"
                      + po.getRespondentName()
                      + "于协议生效后 3 个工作日内向投诉人"
                      + po.getComplainantName()
                      + "退还约定款项人民币 "
                      + po.getClaimAmount()
                      + " 元。")));
    } catch (Exception ex) {
      created.setTermsJson("[]");
    }
    created.setRefundAmount(po.getClaimAmount());
    created.setSignedStatus("待签章");
    created.setTouristSigned(0);
    mediationMapper.insert(created);
    return created;
  }

  private void appendTimeline(
      Long caseId,
      String actor,
      String actorRole,
      String actorType,
      String action,
      String detail,
      String visibility,
      boolean isSystem) {
    CaseTimelinePO node = new CaseTimelinePO();
    node.setTimelineUid("tl-" + UUID.randomUUID().toString().replace("-", "").substring(0, 10));
    node.setCaseId(caseId);
    node.setEventTime(LocalDateTime.now());
    node.setActor(actor);
    node.setActorRole(actorRole);
    node.setActorType(actorType);
    node.setAction(action);
    node.setDetail(detail);
    node.setVisibility(visibility);
    node.setIsSystem(isSystem ? 1 : 0);
    timelineMapper.insert(node);
  }

  private String resolveUniqueMediationDocNo(String caseNo) {
    String year = String.valueOf(LocalDateTime.now().getYear());
    String shortSuffix = caseNo.substring(Math.max(0, caseNo.length() - 4));
    String candidate = "海文旅调字〔" + year + "〕" + shortSuffix + "号";
    Long existing =
        mediationMapper.selectCount(
            new LambdaQueryWrapper<MediationAgreementPO>()
                .eq(MediationAgreementPO::getDocNo, candidate));
    if (existing == 0) {
      return candidate;
    }
    String fullSlug = caseNo.replace("HZ-", "");
    String fullCandidate = "海文旅调字〔" + year + "〕" + fullSlug + "号";
    Long fullExists =
        mediationMapper.selectCount(
            new LambdaQueryWrapper<MediationAgreementPO>()
                .eq(MediationAgreementPO::getDocNo, fullCandidate));
    if (fullExists == 0) {
      return fullCandidate;
    }
    return "海文旅调字〔"
        + year
        + "〕"
        + fullSlug
        + "-"
        + UUID.randomUUID().toString().substring(0, 4)
        + "号";
  }

  private LambdaQueryWrapper<ComplaintCasePO> buildListWrapper(
      String status,
      String urgency,
      List<String> districts,
      List<String> categories,
      String query) {
    LambdaQueryWrapper<ComplaintCasePO> wrapper = new LambdaQueryWrapper<>();
    if (status != null
        && !status.isBlank()
        && !"全部".equals(status.trim())
        && !"all".equalsIgnoreCase(status.trim())) {
      wrapper.eq(ComplaintCasePO::getStatus, status.trim());
    }
    if (urgency != null
        && !urgency.isBlank()
        && !"全部".equals(urgency.trim())
        && !"all".equalsIgnoreCase(urgency.trim())) {
      wrapper.eq(ComplaintCasePO::getUrgency, urgency.trim());
    }
    if (districts != null && !districts.isEmpty()) {
      wrapper.in(ComplaintCasePO::getDistrict, districts);
    }
    if (categories != null && !categories.isEmpty()) {
      wrapper.in(ComplaintCasePO::getCategory, categories);
    }
    if (query != null && !query.isBlank()) {
      String kw = query.trim();
      wrapper.and(
          w ->
              w.like(ComplaintCasePO::getCaseNo, kw)
                  .or()
                  .like(ComplaintCasePO::getTitle, kw)
                  .or()
                  .like(ComplaintCasePO::getRespondentName, kw)
                  .or()
                  .like(ComplaintCasePO::getComplainantName, kw));
    }
    wrapper
        .orderByAsc(ComplaintCasePO::getRemainingHours)
        .orderByDesc(ComplaintCasePO::getUpdatedAt);
    return wrapper;
  }
}
