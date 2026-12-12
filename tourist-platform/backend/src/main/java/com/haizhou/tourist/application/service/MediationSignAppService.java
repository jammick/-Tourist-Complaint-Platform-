package com.haizhou.tourist.application.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.haizhou.tourist.domain.model.CaseStatus;
import com.haizhou.tourist.domain.port.PhoneCryptoPort;
import com.haizhou.tourist.domain.port.StorageProvider;
import com.haizhou.tourist.infrastructure.persistence.entity.CaseTimelinePO;
import com.haizhou.tourist.infrastructure.persistence.entity.ComplaintCasePO;
import com.haizhou.tourist.infrastructure.persistence.entity.MediationAgreementPO;
import com.haizhou.tourist.infrastructure.persistence.mapper.CaseTimelineMapper;
import com.haizhou.tourist.infrastructure.persistence.mapper.ComplaintCaseMapper;
import com.haizhou.tourist.infrastructure.persistence.mapper.MediationAgreementMapper;
import com.haizhou.tourist.infrastructure.security.TouristPrincipal;
import com.haizhou.tourist.interfaces.advice.BizException;
import com.haizhou.tourist.interfaces.dto.MediationSignReq;
import com.haizhou.tourist.interfaces.dto.RejectNegotiationReq;
import com.haizhou.tourist.interfaces.vo.ComplaintDetailVO;
import java.io.ByteArrayInputStream;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.UUID;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class MediationSignAppService {

  private final ComplaintAppService complaintAppService;
  private final ComplaintCaseMapper caseMapper;
  private final MediationAgreementMapper mediationMapper;
  private final CaseTimelineMapper timelineMapper;
  private final StorageProvider storageProvider;
  private final PhoneCryptoPort phoneCryptoPort;

  public MediationSignAppService(
      ComplaintAppService complaintAppService,
      ComplaintCaseMapper caseMapper,
      MediationAgreementMapper mediationMapper,
      CaseTimelineMapper timelineMapper,
      StorageProvider storageProvider,
      PhoneCryptoPort phoneCryptoPort) {
    this.complaintAppService = complaintAppService;
    this.caseMapper = caseMapper;
    this.mediationMapper = mediationMapper;
    this.timelineMapper = timelineMapper;
    this.storageProvider = storageProvider;
    this.phoneCryptoPort = phoneCryptoPort;
  }

  @Transactional
  public ComplaintDetailVO confirmNegotiation(
      String caseNo, MediationSignReq req, TouristPrincipal principal) {
    ComplaintCasePO po = complaintAppService.findByCaseNoOrThrow(caseNo);
    assertOwner(po, principal, "仅反馈人本人可签署和解协议书");

    if (!CaseStatus.NEGOTIATING.getLabel().equals(po.getStatus())) {
      throw new BizException("T-4092", 409, "当前工单状态（" + po.getStatus() + "）不支持签字确认和解方案");
    }

    MediationAgreementPO mediation =
        mediationMapper.selectOne(
            new LambdaQueryWrapper<MediationAgreementPO>()
                .eq(MediationAgreementPO::getCaseId, po.getId()));
    if (mediation == null) {
      throw new BizException("T-4092", 409, "涉事企业尚未发出可签署的电子和解协议");
    }
    if (Integer.valueOf(1).equals(mediation.getTouristSigned())) {
      throw new BizException("T-4091", 409, "和解协议已完成签字，请勿重复提交");
    }

    byte[] sigBytes = decodeSignatureBytes(req.signatureDataUrl());
    String storageKey = "signatures/" + caseNo + ".png";
    storageProvider.store(
        storageKey, new ByteArrayInputStream(sigBytes), "image/png", sigBytes.length);

    LocalDateTime now = LocalDateTime.now();
    mediation.setTouristSigned(1);
    mediation.setTouristSignedAt(now);
    mediation.setSignatureStorageKey(storageKey);
    mediation.setSignatureDataUrl(req.signatureDataUrl().trim());
    mediation.setSignedStatus("已签署");
    if (mediationMapper.updateById(mediation) == 0) {
      throw new OptimisticLockingFailureException("和解协议版本冲突");
    }

    po.setStatus(CaseStatus.SETTLED.getLabel());
    po.setTimeText("已达成和解");
    po.setUrgency("completed");
    po.setRemainingHours(0);
    if (caseMapper.updateById(po) == 0) {
      throw new OptimisticLockingFailureException("工单版本冲突");
    }

    appendTouristTimeline(
        po.getId(),
        po.getComplainantName() + "（" + principal.phoneMasked() + "）",
        "游客签字确认达成和解",
        "已核对并签署《协商和解协议书》（" + mediation.getDocNo() + "），双方协商已达成和解。",
        now);

    return complaintAppService.getComplaintDetail(caseNo);
  }

  @Transactional
  public ComplaintDetailVO rejectNegotiation(
      String caseNo, RejectNegotiationReq req, TouristPrincipal principal) {
    ComplaintCasePO po = complaintAppService.findByCaseNoOrThrow(caseNo);
    assertOwner(po, principal, "仅反馈人本人可拒绝方案或结束协商");

    if (!CaseStatus.PENDING.getLabel().equals(po.getStatus())
        && !CaseStatus.NEGOTIATING.getLabel().equals(po.getStatus())) {
      throw new BizException("T-4092", 409, "当前工单已处于终态（" + po.getStatus() + "），不可重复操作");
    }

    MediationAgreementPO mediation =
        mediationMapper.selectOne(
            new LambdaQueryWrapper<MediationAgreementPO>()
                .eq(MediationAgreementPO::getCaseId, po.getId()));
    if (mediation != null && !Integer.valueOf(1).equals(mediation.getTouristSigned())) {
      mediation.setSignedStatus("已作废");
      if (mediationMapper.updateById(mediation) == 0) {
        throw new OptimisticLockingFailureException("和解协议版本冲突");
      }
    }

    String reason = req.reason().trim();
    LocalDateTime now = LocalDateTime.now();
    po.setStatus(CaseStatus.UNSETTLED.getLabel());
    po.setCloseReason(reason);
    po.setTimeText("协商未达成");
    po.setUrgency("completed");
    po.setRemainingHours(0);
    if (caseMapper.updateById(po) == 0) {
      throw new OptimisticLockingFailureException("工单版本冲突");
    }

    appendTouristTimeline(
        po.getId(),
        po.getComplainantName() + "（" + principal.phoneMasked() + "）",
        "游客拒绝方案并结束协商",
        "游客未接受当前方案，结束本次直连协商（状态：未达成）。原因：" + reason,
        now);

    return complaintAppService.getComplaintDetail(caseNo);
  }

  private void assertOwner(ComplaintCasePO po, TouristPrincipal principal, String message) {
    if (principal == null
        || principal.phone() == null
        || !phoneCryptoPort.hash(principal.phone()).equals(po.getComplainantPhoneHash())) {
      throw new BizException("T-4031", 403, message);
    }
  }

  private void appendTouristTimeline(
      Long caseId, String actor, String action, String detail, LocalDateTime now) {
    CaseTimelinePO tl = new CaseTimelinePO();
    tl.setTimelineUid("tl-" + UUID.randomUUID().toString().replace("-", "").substring(0, 10));
    tl.setCaseId(caseId);
    tl.setEventTime(now);
    tl.setActor(actor);
    tl.setActorRole("游客");
    tl.setActorType("tourist");
    tl.setAction(action);
    tl.setDetail(detail);
    tl.setVisibility("PUBLIC");
    tl.setIsSystem(0);
    timelineMapper.insert(tl);
  }

  private byte[] decodeSignatureBytes(String dataUrl) {
    String trimmed = dataUrl.trim();
    int commaIdx = trimmed.indexOf(',');
    if (trimmed.startsWith("data:") && commaIdx > 0) {
      try {
        return Base64.getDecoder().decode(trimmed.substring(commaIdx + 1));
      } catch (IllegalArgumentException ex) {
        throw new BizException("T-4001", 400, "签名图片编码格式无效");
      }
    }
    throw new BizException("T-4001", 400, "请提交有效的 PNG 电子签名数据");
  }
}
