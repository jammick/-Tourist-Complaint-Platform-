package com.haizhou.tourist.interfaces.assembler;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.haizhou.tourist.infrastructure.persistence.entity.CaseEvaluationPO;
import com.haizhou.tourist.infrastructure.persistence.entity.CaseEvidencePO;
import com.haizhou.tourist.infrastructure.persistence.entity.CaseTimelinePO;
import com.haizhou.tourist.infrastructure.persistence.entity.ComplaintCasePO;
import com.haizhou.tourist.infrastructure.persistence.entity.MediationAgreementPO;
import com.haizhou.tourist.interfaces.vo.CaseEvaluationVO;
import com.haizhou.tourist.interfaces.vo.ComplaintDetailVO;
import com.haizhou.tourist.interfaces.vo.ComplaintSummaryVO;
import com.haizhou.tourist.interfaces.vo.EvidenceVO;
import com.haizhou.tourist.interfaces.vo.MediationProposalVO;
import com.haizhou.tourist.interfaces.vo.TimeInfoVO;
import com.haizhou.tourist.interfaces.vo.TimelineNodeVO;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.springframework.beans.factory.annotation.Autowired;

@Mapper(componentModel = "spring")
public abstract class ComplaintAssembler {

  private static final DateTimeFormatter TS_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");

  @Autowired protected ObjectMapper objectMapper;

  @Mapping(target = "id", source = "caseNo")
  @Mapping(target = "timeInfo", expression = "java(toTimeInfo(po))")
  @Mapping(target = "createdAt", expression = "java(formatDateTime(po.getCreatedAt()))")
  @Mapping(target = "updatedAt", expression = "java(formatDateTime(po.getUpdatedAt()))")
  public abstract ComplaintSummaryVO toSummaryVO(ComplaintCasePO po);

  @Mapping(target = "id", source = "evidenceUid")
  public abstract EvidenceVO toEvidenceVO(CaseEvidencePO po);

  @Mapping(target = "id", source = "timelineUid")
  @Mapping(target = "time", expression = "java(formatDateTime(po.getEventTime()))")
  @Mapping(target = "title", source = "action")
  public abstract TimelineNodeVO toTimelineNodeVO(CaseTimelinePO po);

  public MediationProposalVO toMediationProposalVO(MediationAgreementPO po, String district) {
    if (po == null) {
      return null;
    }
    List<String> terms = parseStringList(po.getTermsJson());
    StringBuilder commitment = new StringBuilder();
    for (int i = 0; i < terms.size(); i++) {
      if (i > 0) {
        commitment.append('\n');
      }
      commitment.append(i + 1).append(". ").append(terms.get(i));
    }
    return new MediationProposalVO(
        po.getDocNo(),
        formatDateTime(po.getCreatedAt()),
        "经" + district + "文旅部门主持调解，投诉人与被投诉人自愿达成如下协议：",
        po.getRefundAmount(),
        commitment.toString(),
        po.getTouristSigned() != null && po.getTouristSigned() == 1,
        formatDateTime(po.getTouristSignedAt()),
        po.getSignatureDataUrl());
  }

  public CaseEvaluationVO toEvaluationVO(CaseEvaluationPO po) {
    if (po == null) {
      return null;
    }
    return new CaseEvaluationVO(
        po.getSubmitted() != null && po.getSubmitted() == 1,
        po.getSpeedRating() == null ? 0 : po.getSpeedRating(),
        po.getAttitudeRating() == null ? 0 : po.getAttitudeRating(),
        po.getResultRating() == null ? 0 : po.getResultRating(),
        po.getComment() == null ? "" : po.getComment(),
        formatDateTime(po.getSubmittedAt()),
        po.getReviewRequested() != null && po.getReviewRequested() == 1,
        po.getReviewReason(),
        formatDateTime(po.getReviewRequestedAt()));
  }

  public ComplaintDetailVO toDetailVO(
      ComplaintCasePO po,
      List<CaseEvidencePO> evidences,
      List<CaseTimelinePO> timeline,
      MediationAgreementPO mediation,
      CaseEvaluationPO evaluation) {
    return new ComplaintDetailVO(
        po.getCaseNo(),
        po.getTitle(),
        po.getCategory(),
        po.getStatus(),
        toTimeInfo(po),
        formatDateTime(po.getCreatedAt()),
        formatDateTime(po.getUpdatedAt()),
        po.getDistrict(),
        po.getDepartmentName(),
        po.getDepartmentReason(),
        po.getDepartmentPhone(),
        po.getRespondentName(),
        po.getRespondentAddress(),
        po.getIncidentDate() == null ? "" : po.getIncidentDate().toString(),
        po.getClaimAmount(),
        po.getDescription(),
        po.getDemands(),
        po.getComplainantName(),
        po.getComplainantPhoneMasked(),
        evidences.stream().map(this::toEvidenceVO).toList(),
        timeline.stream().map(this::toTimelineNodeVO).toList(),
        toMediationProposalVO(mediation, po.getDistrict()),
        toEvaluationVO(evaluation),
        po.getTransferNote(),
        List.of());
  }

  protected TimeInfoVO toTimeInfo(ComplaintCasePO po) {
    String urgency = po.getUrgency();
    if ("已结案".equals(po.getStatus())) {
      urgency = "completed";
    }
    return new TimeInfoVO(po.getTimeText(), urgency == null ? "normal" : urgency);
  }

  protected String formatDateTime(LocalDateTime dt) {
    return dt == null ? null : dt.format(TS_FMT);
  }

  private List<String> parseStringList(String json) {
    if (json == null || json.isBlank()) {
      return List.of();
    }
    try {
      return objectMapper.readValue(json, new TypeReference<>() {});
    } catch (Exception ex) {
      return List.of();
    }
  }
}
