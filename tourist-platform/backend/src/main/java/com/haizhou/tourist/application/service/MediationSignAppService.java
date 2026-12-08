package com.haizhou.tourist.application.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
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
import com.haizhou.tourist.interfaces.vo.ComplaintDetailVO;
import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;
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
  public ComplaintDetailVO signMediation(
      String caseNo, MediationSignReq req, TouristPrincipal principal) {
    ComplaintCasePO po = complaintAppService.findByCaseNoOrThrow(caseNo);
    if (principal == null
        || principal.phone() == null
        || !phoneCryptoPort.hash(principal.phone()).equals(po.getComplainantPhoneHash())) {
      throw new BizException("T-4031", 403, "仅投诉人本人可签署调解协议书");
    }
    if (!"调解中".equals(po.getStatus())) {
      throw new BizException("T-4092", 409, "当前案件状态（" + po.getStatus() + "）不支持在线签字确认调解书");
    }

    MediationAgreementPO mediation =
        mediationMapper.selectOne(
            new LambdaQueryWrapper<MediationAgreementPO>()
                .eq(MediationAgreementPO::getCaseId, po.getId()));
    if (mediation == null) {
      throw new BizException("T-4092", 409, "本案尚未生成电子调解协议书");
    }
    if (Integer.valueOf(1).equals(mediation.getTouristSigned())) {
      throw new BizException("T-4091", 409, "调解协议书已完成签字，请勿重复提交");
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
    mediation.setSignedStatus("已达成");
    if (mediationMapper.updateById(mediation) == 0) {
      throw new OptimisticLockingFailureException("调解协议书版本冲突");
    }

    po.setStatus("已结案");
    po.setTimeText("按期办结");
    po.setUrgency("normal");
    po.setRemainingHours(0);
    if (caseMapper.updateById(po) == 0) {
      throw new OptimisticLockingFailureException("案件状态版本冲突");
    }

    CaseTimelinePO tl = new CaseTimelinePO();
    tl.setTimelineUid("tl-" + UUID.randomUUID().toString().replace("-", "").substring(0, 10));
    tl.setCaseId(po.getId());
    tl.setEventTime(now);
    tl.setActor(po.getComplainantName() + "（" + principal.phoneMasked() + "）");
    tl.setActorRole("游客");
    tl.setActorType("tourist");
    tl.setAction("游客在线签署调解协议书并结案");
    tl.setDetail("投诉人已核对调解方案并完成电子签名（文号：" + mediation.getDocNo() + "），案件自动流转至已结案。");
    tl.setVisibility("PUBLIC");
    tl.setIsSystem(0);
    timelineMapper.insert(tl);

    return complaintAppService.getComplaintDetail(caseNo);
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
    return trimmed.getBytes(StandardCharsets.UTF_8);
  }
}
