package com.haizhou.enterprise.application.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.haizhou.enterprise.domain.model.CaseStatus;
import com.haizhou.enterprise.domain.model.SettlementPlan;
import com.haizhou.enterprise.domain.policy.EnterpriseSlaEngine;
import com.haizhou.enterprise.domain.policy.NegotiationStateMachine;
import com.haizhou.enterprise.domain.policy.ReceiptNoGenerator;
import com.haizhou.enterprise.domain.policy.ResponseValidationPolicy;
import com.haizhou.enterprise.domain.port.NotificationProvider;
import com.haizhou.enterprise.infrastructure.doc.SettlementPdfGenerator;
import com.haizhou.enterprise.infrastructure.persistence.entity.CaseTimelinePO;
import com.haizhou.enterprise.infrastructure.persistence.entity.DesensitizedCasePO;
import com.haizhou.enterprise.infrastructure.persistence.entity.EnterpriseResponsePO;
import com.haizhou.enterprise.infrastructure.persistence.entity.MediationAgreementPO;
import com.haizhou.enterprise.infrastructure.persistence.mapper.CaseTimelineMapper;
import com.haizhou.enterprise.infrastructure.persistence.mapper.DesensitizedCaseMapper;
import com.haizhou.enterprise.infrastructure.persistence.mapper.EnterpriseResponseMapper;
import com.haizhou.enterprise.infrastructure.persistence.mapper.MediationAgreementMapper;
import com.haizhou.enterprise.infrastructure.security.EnterprisePrincipal;
import com.haizhou.enterprise.interfaces.advice.BizException;
import com.haizhou.enterprise.interfaces.assembler.EnterpriseCaseAssembler;
import com.haizhou.enterprise.interfaces.dto.AiDecisionReq;
import com.haizhou.enterprise.interfaces.dto.SubmitResponseReq;
import com.haizhou.enterprise.interfaces.dto.TerminateNegotiationReq;
import com.haizhou.enterprise.interfaces.vo.AiAssistVO;
import com.haizhou.enterprise.interfaces.vo.EnterpriseCaseVO;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.UUID;
import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ResponseSubmitAppService {

  private static final DateTimeFormatter TS_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");

  private final EnterpriseInboxService inboxService;
  private final DesensitizedCaseMapper caseMapper;
  private final EnterpriseResponseMapper responseMapper;
  private final MediationAgreementMapper agreementMapper;
  private final CaseTimelineMapper timelineMapper;
  private final ResponseValidationPolicy validationPolicy;
  private final NegotiationStateMachine stateMachine;
  private final EnterpriseSlaEngine slaEngine;
  private final ReceiptNoGenerator receiptNoGenerator;
  private final NotificationProvider notificationProvider;
  private final SettlementPdfGenerator pdfGenerator;
  private final EnterpriseCaseAssembler assembler;
  private final ObjectMapper objectMapper;
  private final CacheManager cacheManager;

  public ResponseSubmitAppService(
      EnterpriseInboxService inboxService,
      DesensitizedCaseMapper caseMapper,
      EnterpriseResponseMapper responseMapper,
      MediationAgreementMapper agreementMapper,
      CaseTimelineMapper timelineMapper,
      ResponseValidationPolicy validationPolicy,
      NegotiationStateMachine stateMachine,
      EnterpriseSlaEngine slaEngine,
      ReceiptNoGenerator receiptNoGenerator,
      NotificationProvider notificationProvider,
      SettlementPdfGenerator pdfGenerator,
      EnterpriseCaseAssembler assembler,
      ObjectMapper objectMapper,
      CacheManager cacheManager) {
    this.inboxService = inboxService;
    this.caseMapper = caseMapper;
    this.responseMapper = responseMapper;
    this.agreementMapper = agreementMapper;
    this.timelineMapper = timelineMapper;
    this.validationPolicy = validationPolicy;
    this.stateMachine = stateMachine;
    this.slaEngine = slaEngine;
    this.receiptNoGenerator = receiptNoGenerator;
    this.notificationProvider = notificationProvider;
    this.pdfGenerator = pdfGenerator;
    this.assembler = assembler;
    this.objectMapper = objectMapper;
    this.cacheManager = cacheManager;
  }

  @Transactional
  public EnterpriseCaseVO submitResponse(
      String token, SubmitResponseReq req, EnterprisePrincipal principal) {
    DesensitizedCasePO casePo = inboxService.findByTokenAndVerifyScope(token, principal);
    CaseStatus current = CaseStatus.fromLabel(casePo.getStatus());

    ResponseValidationPolicy.ValidatedResponse validated =
        validationPolicy.validateAndNormalize(
            req.statement(),
            req.settlementPlan(),
            req.proposedAmount(),
            casePo.getClaimAmount(),
            req.confirmedTruthful());

    CaseStatus targetStatus =
        validated.plan() == SettlementPlan.REJECT ? CaseStatus.UNSETTLED : CaseStatus.NEGOTIATING;
    stateMachine.requireTransition(current, targetStatus);

    MediationAgreementPO existingAgreement =
        agreementMapper.selectOne(
            new LambdaQueryWrapper<MediationAgreementPO>()
                .eq(MediationAgreementPO::getCaseId, casePo.getId()));
    if (existingAgreement != null
        && Integer.valueOf(1).equals(existingAgreement.getTouristSigned())) {
      throw new BizException("E-4092", 409, "消费者已完成协议签署，不可再变更和解方案");
    }

    LocalDateTime now = LocalDateTime.now();
    EnterpriseResponsePO existingResp =
        responseMapper.selectOne(
            new LambdaQueryWrapper<EnterpriseResponsePO>()
                .eq(EnterpriseResponsePO::getCaseId, casePo.getId()));

    String receiptNo;
    int revisionNo;
    if (existingResp == null) {
      receiptNo = resolveUniqueReceiptNo(now, casePo.getCaseNo());
      revisionNo = 1;
      EnterpriseResponsePO respPo = new EnterpriseResponsePO();
      respPo.setCaseId(casePo.getId());
      respPo.setReceiptNo(receiptNo);
      respPo.setResponderUnit(casePo.getRespondentName());
      respPo.setStatement(validated.statement());
      respPo.setSettlementPlan(validated.plan().getCode());
      respPo.setProposedAmount(validated.proposedAmount());
      respPo.setAttachmentsJson(toJson(req.attachments()));
      respPo.setConfirmedTruthful(1);
      respPo.setRevisionNo(revisionNo);
      respPo.setSubmittedAt(now);
      try {
        responseMapper.insert(respPo);
      } catch (DuplicateKeyException ex) {
        throw new BizException("E-4091", 409, "协商回执写入冲突，请刷新后重试");
      }
    } else {
      receiptNo = existingResp.getReceiptNo();
      revisionNo = (existingResp.getRevisionNo() == null ? 1 : existingResp.getRevisionNo()) + 1;
      existingResp.setStatement(validated.statement());
      existingResp.setSettlementPlan(validated.plan().getCode());
      existingResp.setProposedAmount(validated.proposedAmount());
      if (req.attachments() != null && !req.attachments().isEmpty()) {
        existingResp.setAttachmentsJson(toJson(req.attachments()));
      }
      existingResp.setRevisionNo(revisionNo);
      existingResp.setSubmittedAt(now);
      if (responseMapper.updateById(existingResp) == 0) {
        throw new OptimisticLockingFailureException("回执版本冲突");
      }
    }

    if (targetStatus == CaseStatus.NEGOTIATING) {
      upsertPendingAgreement(casePo, existingAgreement, validated, now);
      if (current == CaseStatus.PENDING) {
        LocalDateTime sevenDaysDue = now.plusDays(7);
        casePo.setDeadlineDueAt(sevenDaysDue);
        var sla = slaEngine.evaluate(CaseStatus.NEGOTIATING, sevenDaysDue, now);
        casePo.setUrgency(sla.urgency());
        casePo.setTimeText(sla.timeText());
        casePo.setRemainingHours(sla.remainingHours());
      }
      String planSummary =
          validated.plan().getLabel() + " ¥" + validated.proposedAmount().toPlainString();
      casePo.setStatus(CaseStatus.NEGOTIATING.getLabel());
      casePo.setEnterpriseResponded(1);
      casePo.setEnterpriseResponseSummary(
          "企业已提交协商方案（" + planSummary + "，第 " + revisionNo + " 轮），等待消费者确认。");
      appendTimeline(
          casePo.getId(),
          now,
          casePo.getRespondentName(),
          revisionNo == 1 ? "企业提出协商退赔方案" : "企业修订协商退赔方案（第 " + revisionNo + " 轮）",
          "回执编号 " + receiptNo + "（" + planSummary + "），已同步更新《协商和解协议书》等待游客在线签字确认。");
    } else {
      voidAgreementIfPresent(existingAgreement);
      casePo.setStatus(CaseStatus.UNSETTLED.getLabel());
      casePo.setEnterpriseResponded(1);
      casePo.setEnterpriseResponseSummary("企业选择拒绝退赔并结束本次协商（回执号 " + receiptNo + "）。");
      casePo.setCloseReason(validated.statement());
      casePo.setUrgency("completed");
      casePo.setTimeText("协商未达成");
      casePo.setRemainingHours(0);
      appendTimeline(
          casePo.getId(),
          now,
          casePo.getRespondentName(),
          "企业拒绝退赔并结束协商",
          "回执编号 " + receiptNo + "，企业说明：" + validated.statement());
    }

    if (caseMapper.updateById(casePo) == 0) {
      throw new OptimisticLockingFailureException("工单版本冲突");
    }

    evictDashboardCache();
    notificationProvider.notifyCaseResponded(
        casePo.getCaseNo(), receiptNo, casePo.getRespondentName());
    return inboxService.getCaseByToken(token, principal);
  }

  @Transactional
  public EnterpriseCaseVO terminateNegotiation(
      String token, TerminateNegotiationReq req, EnterprisePrincipal principal) {
    DesensitizedCasePO casePo = inboxService.findByTokenAndVerifyScope(token, principal);
    CaseStatus current = CaseStatus.fromLabel(casePo.getStatus());
    stateMachine.requireTransition(current, CaseStatus.UNSETTLED);

    String reason = req.reason().trim();
    MediationAgreementPO existingAgreement =
        agreementMapper.selectOne(
            new LambdaQueryWrapper<MediationAgreementPO>()
                .eq(MediationAgreementPO::getCaseId, casePo.getId()));
    voidAgreementIfPresent(existingAgreement);

    LocalDateTime now = LocalDateTime.now();
    casePo.setStatus(CaseStatus.UNSETTLED.getLabel());
    casePo.setCloseReason(reason);
    casePo.setUrgency("completed");
    casePo.setTimeText("协商未达成");
    casePo.setRemainingHours(0);
    if (caseMapper.updateById(casePo) == 0) {
      throw new OptimisticLockingFailureException("工单版本冲突");
    }

    appendTimeline(casePo.getId(), now, casePo.getRespondentName(), "企业主动终止协商", "终止说明：" + reason);

    evictDashboardCache();
    return inboxService.getCaseByToken(token, principal);
  }

  @Transactional
  public AiAssistVO decideAiAssist(String token, AiDecisionReq req, EnterprisePrincipal principal) {
    DesensitizedCasePO casePo = inboxService.findByTokenAndVerifyScope(token, principal);
    AiAssistVO current = assembler.toAiAssistVO(casePo);
    String note =
        req.modifiedNote() == null || req.modifiedNote().isBlank()
            ? current.modifiedNote()
            : req.modifiedNote().trim();
    AiAssistVO updated =
        new AiAssistVO(
            current.confidenceLabel(),
            current.summaryPoints(),
            current.suggestedPlan(),
            current.suggestedMinAmount(),
            current.suggestedMaxAmount(),
            current.draftReply(),
            req.decision(),
            note);
    casePo.setAiExtJson(toJson(updated));
    if (caseMapper.updateById(casePo) == 0) {
      throw new OptimisticLockingFailureException("工单版本冲突");
    }
    return updated;
  }

  public byte[] renderSettlementPdf(String token, EnterprisePrincipal principal) {
    DesensitizedCasePO casePo = inboxService.findByTokenAndVerifyScope(token, principal);
    MediationAgreementPO agreement =
        agreementMapper.selectOne(
            new LambdaQueryWrapper<MediationAgreementPO>()
                .eq(MediationAgreementPO::getCaseId, casePo.getId()));
    if (agreement == null) {
      throw new BizException("E-4041", 404, "该工单尚未生成《协商和解协议书》，请先提交退赔协商方案");
    }
    var docVo = assembler.toSettlementDocVO(agreement);
    var model =
        new SettlementPdfGenerator.SettlementPdfModel(
            docVo.docNo(),
            casePo.getCaseNo(),
            docVo.createdAt(),
            docVo.complainantName(),
            docVo.respondentName(),
            docVo.disputeSummary(),
            docVo.terms(),
            docVo.refundAmount() == null ? BigDecimal.ZERO : docVo.refundAmount(),
            docVo.signedStatus(),
            docVo.touristSigned() && !docVo.touristSignedAt().isBlank()
                ? docVo.touristSignedAt()
                : null);
    return pdfGenerator.generate(model);
  }

  private void upsertPendingAgreement(
      DesensitizedCasePO casePo,
      MediationAgreementPO existing,
      ResponseValidationPolicy.ValidatedResponse validated,
      LocalDateTime now) {
    List<String> terms =
        List.of(
            casePo.getRespondentName()
                + "于消费者确认签署后 3 个工作日内，向消费者办理"
                + validated.plan().getLabel()
                + "人民币 "
                + validated.proposedAmount().toPlainString()
                + " 元。",
            "企业书面承诺方案内容：" + validated.statement(),
            "上述款项履约完毕后，双方就本次消费纠纷达成完全和解。");
    if (existing == null) {
      MediationAgreementPO doc = new MediationAgreementPO();
      doc.setCaseId(casePo.getId());
      doc.setDocNo(buildSettlementDocNo(now, casePo.getCaseNo()));
      doc.setComplainantName(casePo.getComplainantName());
      doc.setRespondentName(casePo.getRespondentName());
      doc.setDisputeSummary(casePo.getSummary());
      doc.setTermsJson(toJson(terms));
      doc.setRefundAmount(validated.proposedAmount());
      doc.setSignedStatus("待确认");
      doc.setTouristSigned(0);
      agreementMapper.insert(doc);
    } else {
      existing.setTermsJson(toJson(terms));
      existing.setRefundAmount(validated.proposedAmount());
      existing.setSignedStatus("待确认");
      existing.setTouristSigned(0);
      if (agreementMapper.updateById(existing) == 0) {
        throw new OptimisticLockingFailureException("协商协议版本冲突");
      }
    }
  }

  private void voidAgreementIfPresent(MediationAgreementPO existing) {
    if (existing != null && !Integer.valueOf(1).equals(existing.getTouristSigned())) {
      existing.setSignedStatus("已作废");
      agreementMapper.updateById(existing);
    }
  }

  private String buildSettlementDocNo(LocalDateTime now, String caseNo) {
    if (caseNo != null && caseNo.startsWith("HZ-")) {
      return "HZ-SETTLE-" + caseNo.substring(3);
    }
    return "HZ-SETTLE-" + now.format(DateTimeFormatter.ofPattern("yyyyMMdd")) + "-0001";
  }

  private void appendTimeline(
      Long caseId, LocalDateTime now, String actor, String action, String detail) {
    CaseTimelinePO tl = new CaseTimelinePO();
    tl.setTimelineUid("tl-" + UUID.randomUUID().toString().replace("-", "").substring(0, 10));
    tl.setCaseId(caseId);
    tl.setEventTime(now);
    tl.setActor(actor);
    tl.setActorRole("涉事企业");
    tl.setActorType("enterprise");
    tl.setAction(action);
    tl.setDetail(detail);
    tl.setVisibility("PUBLIC");
    tl.setIsSystem(0);
    timelineMapper.insert(tl);
  }

  private String resolveUniqueReceiptNo(LocalDateTime now, String caseNo) {
    String candidate = receiptNoGenerator.nextReceiptNo(now.toLocalDate(), caseNo);
    Long existing =
        responseMapper.selectCount(
            new LambdaQueryWrapper<EnterpriseResponsePO>()
                .eq(EnterpriseResponsePO::getReceiptNo, candidate));
    if (existing == 0) {
      return candidate;
    }
    for (int i = 0; i < 6; i++) {
      String randomCandidate = receiptNoGenerator.nextReceiptNo(now.toLocalDate(), null);
      Long exists =
          responseMapper.selectCount(
              new LambdaQueryWrapper<EnterpriseResponsePO>()
                  .eq(EnterpriseResponsePO::getReceiptNo, randomCandidate));
      if (exists == 0) {
        return randomCandidate;
      }
    }
    return candidate + "-" + UUID.randomUUID().toString().substring(0, 4).toUpperCase();
  }

  private String toJson(Object obj) {
    try {
      return objectMapper.writeValueAsString(obj);
    } catch (Exception ex) {
      throw new IllegalStateException("JSON 序列化失败", ex);
    }
  }

  private void evictDashboardCache() {
    Cache cache = cacheManager.getCache("dashboardOverview");
    if (cache != null) {
      cache.clear();
    }
  }
}
