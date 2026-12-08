package com.haizhou.enterprise.application.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.haizhou.enterprise.domain.model.SettlementPlan;
import com.haizhou.enterprise.domain.policy.ReceiptNoGenerator;
import com.haizhou.enterprise.domain.policy.ResponseValidationPolicy;
import com.haizhou.enterprise.domain.port.NotificationProvider;
import com.haizhou.enterprise.infrastructure.persistence.entity.CaseTimelinePO;
import com.haizhou.enterprise.infrastructure.persistence.entity.DesensitizedCasePO;
import com.haizhou.enterprise.infrastructure.persistence.entity.EnterpriseResponsePO;
import com.haizhou.enterprise.infrastructure.persistence.mapper.CaseTimelineMapper;
import com.haizhou.enterprise.infrastructure.persistence.mapper.DesensitizedCaseMapper;
import com.haizhou.enterprise.infrastructure.persistence.mapper.EnterpriseResponseMapper;
import com.haizhou.enterprise.infrastructure.security.EnterprisePrincipal;
import com.haizhou.enterprise.interfaces.advice.BizException;
import com.haizhou.enterprise.interfaces.dto.SubmitResponseReq;
import com.haizhou.enterprise.interfaces.vo.EnterpriseCaseVO;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ResponseSubmitAppService {

  private final EnterpriseInboxService inboxService;
  private final DesensitizedCaseMapper caseMapper;
  private final EnterpriseResponseMapper responseMapper;
  private final CaseTimelineMapper timelineMapper;
  private final ResponseValidationPolicy validationPolicy;
  private final ReceiptNoGenerator receiptNoGenerator;
  private final NotificationProvider notificationProvider;
  private final ObjectMapper objectMapper;

  public ResponseSubmitAppService(
      EnterpriseInboxService inboxService,
      DesensitizedCaseMapper caseMapper,
      EnterpriseResponseMapper responseMapper,
      CaseTimelineMapper timelineMapper,
      ResponseValidationPolicy validationPolicy,
      ReceiptNoGenerator receiptNoGenerator,
      NotificationProvider notificationProvider,
      ObjectMapper objectMapper) {
    this.inboxService = inboxService;
    this.caseMapper = caseMapper;
    this.responseMapper = responseMapper;
    this.timelineMapper = timelineMapper;
    this.validationPolicy = validationPolicy;
    this.receiptNoGenerator = receiptNoGenerator;
    this.notificationProvider = notificationProvider;
    this.objectMapper = objectMapper;
  }

  @Transactional
  public EnterpriseCaseVO submitResponse(
      String token, SubmitResponseReq req, EnterprisePrincipal principal) {
    DesensitizedCasePO casePo = inboxService.findByTokenAndVerifyScope(token, principal);

    if ("已结案".equals(casePo.getStatus()) || "已移送".equals(casePo.getStatus())) {
      throw new BizException("E-4092", 409, "案件已结案或已移送执法，无法再提交答辩");
    }
    EnterpriseResponsePO existing =
        responseMapper.selectOne(
            new LambdaQueryWrapper<EnterpriseResponsePO>()
                .eq(EnterpriseResponsePO::getCaseId, casePo.getId()));
    if (existing != null || Integer.valueOf(1).equals(casePo.getEnterpriseResponded())) {
      throw new BizException("E-4091", 409, "该工单已完成正式答辩归档，不可重复提交");
    }

    ResponseValidationPolicy.ValidatedResponse validated =
        validationPolicy.validateAndNormalize(
            req.statement(),
            req.settlementPlan(),
            req.proposedAmount(),
            casePo.getClaimAmount(),
            req.confirmedTruthful());

    LocalDateTime now = LocalDateTime.now();
    String receiptNo = resolveUniqueReceiptNo(now, casePo.getCaseNo());

    EnterpriseResponsePO respPo = new EnterpriseResponsePO();
    respPo.setCaseId(casePo.getId());
    respPo.setReceiptNo(receiptNo);
    respPo.setResponderUnit(casePo.getRespondentName());
    respPo.setStatement(validated.statement());
    respPo.setSettlementPlan(validated.plan().getCode());
    respPo.setProposedAmount(validated.proposedAmount());
    respPo.setAttachmentsJson(toJson(req.attachments()));
    respPo.setConfirmedTruthful(1);
    respPo.setSubmittedAt(now);

    try {
      responseMapper.insert(respPo);
    } catch (DuplicateKeyException ex) {
      throw new BizException("E-4091", 409, "该工单已完成正式答辩归档，不可重复提交");
    }

    String planSummary =
        validated.plan() == SettlementPlan.REJECT
            ? "不同意退赔方案，已附情况说明"
            : validated.plan().getLabel() + " ¥" + validated.proposedAmount().toPlainString();

    CaseTimelinePO tl = new CaseTimelinePO();
    tl.setTimelineUid("tl-" + UUID.randomUUID().toString().replace("-", "").substring(0, 10));
    tl.setCaseId(casePo.getId());
    tl.setEventTime(now);
    tl.setActor(casePo.getRespondentName());
    tl.setActorRole("被投诉企业");
    tl.setActorType("enterprise");
    tl.setAction("企业已提交正式答辩与和解回执");
    tl.setDetail("回执编号 " + receiptNo + "（" + planSummary + "），已同步至承办单位审核。");
    tl.setVisibility("PUBLIC");
    tl.setIsSystem(0);
    timelineMapper.insert(tl);

    casePo.setEnterpriseResponded(1);
    casePo.setEnterpriseResponseSummary("企业已通过应答链接回复（" + planSummary + "），回执号 " + receiptNo);
    if (!"已结案".equals(casePo.getStatus()) && !"已移送".equals(casePo.getStatus())) {
      casePo.setStatus("调解中");
    }
    if (caseMapper.updateById(casePo) == 0) {
      throw new OptimisticLockingFailureException("工单版本冲突");
    }

    notificationProvider.notifyCaseResponded(
        casePo.getCaseNo(), receiptNo, casePo.getRespondentName());

    return inboxService.getCaseByToken(token, principal);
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
    return "HZ-RESP-"
        + now.toLocalDate().toString().replace("-", "")
        + "-"
        + UUID.randomUUID().toString().substring(0, 4).toUpperCase();
  }

  private String toJson(List<?> list) {
    if (list == null || list.isEmpty()) {
      return "[]";
    }
    try {
      return objectMapper.writeValueAsString(list);
    } catch (Exception ex) {
      return "[]";
    }
  }
}
