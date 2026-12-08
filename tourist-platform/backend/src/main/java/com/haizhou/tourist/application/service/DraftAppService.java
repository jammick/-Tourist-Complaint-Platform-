package com.haizhou.tourist.application.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.haizhou.tourist.domain.port.PhoneCryptoPort;
import com.haizhou.tourist.infrastructure.persistence.entity.ComplaintDraftPO;
import com.haizhou.tourist.infrastructure.persistence.mapper.ComplaintDraftMapper;
import com.haizhou.tourist.interfaces.advice.BizException;
import com.haizhou.tourist.interfaces.dto.SaveDraftReq;
import com.haizhou.tourist.interfaces.vo.DraftVO;
import java.time.format.DateTimeFormatter;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class DraftAppService {

  private static final DateTimeFormatter TS_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");

  private final ComplaintDraftMapper draftMapper;
  private final PhoneCryptoPort phoneCryptoPort;
  private final ObjectMapper objectMapper;

  public DraftAppService(
      ComplaintDraftMapper draftMapper,
      PhoneCryptoPort phoneCryptoPort,
      ObjectMapper objectMapper) {
    this.draftMapper = draftMapper;
    this.phoneCryptoPort = phoneCryptoPort;
    this.objectMapper = objectMapper;
  }

  public DraftVO getCurrentDraft(String clientKey) {
    validateClientKey(clientKey);
    ComplaintDraftPO po =
        draftMapper.selectOne(
            new LambdaQueryWrapper<ComplaintDraftPO>()
                .eq(ComplaintDraftPO::getClientKey, clientKey));
    if (po == null) {
      return null;
    }
    return toDraftVO(po);
  }

  @Transactional
  public DraftVO saveCurrentDraft(String clientKey, SaveDraftReq req) {
    validateClientKey(clientKey);
    ComplaintDraftPO po =
        draftMapper.selectOne(
            new LambdaQueryWrapper<ComplaintDraftPO>()
                .eq(ComplaintDraftPO::getClientKey, clientKey));
    boolean isNew = po == null;
    if (isNew) {
      po = new ComplaintDraftPO();
      po.setClientKey(clientKey);
    }
    po.setStep(req.step());
    po.setNarrative(req.narrative());
    po.setTitle(req.title());
    po.setCategory(req.category());
    po.setDistrict(req.district());
    po.setRespondentName(req.respondentName());
    po.setIncidentDate(req.incidentDate());
    po.setClaimAmount(req.claimAmount());
    po.setDemands(req.demands());
    po.setComplainantName(req.complainantName());
    if (req.complainantPhone() != null && !req.complainantPhone().isBlank()) {
      po.setComplainantPhoneEnc(phoneCryptoPort.encrypt(req.complainantPhone()));
      po.setComplainantPhoneMasked(phoneCryptoPort.mask(req.complainantPhone()));
    }
    po.setConsentChecked(req.consentChecked() ? 1 : 0);
    po.setEvidencesJson(toJson(req.evidences()));
    po.setExtractedFieldsJson(toJson(req.extractedFields()));

    if (isNew) {
      draftMapper.insert(po);
    } else {
      draftMapper.updateById(po);
    }
    return toDraftVO(po);
  }

  @Transactional
  public void deleteCurrentDraft(String clientKey) {
    validateClientKey(clientKey);
    draftMapper.physicalDeleteByClientKey(clientKey);
  }

  private void validateClientKey(String clientKey) {
    if (clientKey == null || clientKey.isBlank()) {
      throw new BizException("T-4001", 400, "缺少草稿标识 X-Client-Key 或登录态");
    }
  }

  private DraftVO toDraftVO(ComplaintDraftPO po) {
    return new DraftVO(
        po.getStep() == null ? 1 : po.getStep(),
        po.getNarrative(),
        po.getTitle(),
        po.getCategory(),
        po.getDistrict(),
        po.getRespondentName(),
        po.getIncidentDate(),
        po.getClaimAmount(),
        po.getDemands(),
        po.getComplainantName(),
        po.getComplainantPhoneMasked(),
        parseList(po.getEvidencesJson(), new TypeReference<>() {}),
        po.getConsentChecked() != null && po.getConsentChecked() == 1,
        parseList(po.getExtractedFieldsJson(), new TypeReference<>() {}),
        po.getUpdatedAt() == null ? "" : po.getUpdatedAt().format(TS_FMT));
  }

  private String toJson(Object value) {
    if (value == null) {
      return "[]";
    }
    try {
      return objectMapper.writeValueAsString(value);
    } catch (Exception ex) {
      return "[]";
    }
  }

  private <T> List<T> parseList(String json, TypeReference<List<T>> typeRef) {
    if (json == null || json.isBlank()) {
      return List.of();
    }
    try {
      return objectMapper.readValue(json, typeRef);
    } catch (Exception ex) {
      return List.of();
    }
  }
}
