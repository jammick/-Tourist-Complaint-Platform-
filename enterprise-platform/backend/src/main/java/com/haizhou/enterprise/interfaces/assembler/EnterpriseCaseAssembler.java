package com.haizhou.enterprise.interfaces.assembler;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.haizhou.enterprise.domain.model.CaseStatus;
import com.haizhou.enterprise.domain.model.DeadlineTone;
import com.haizhou.enterprise.domain.model.ResponseStatus;
import com.haizhou.enterprise.domain.port.AiExtensionPort;
import com.haizhou.enterprise.infrastructure.persistence.entity.CaseEvidencePO;
import com.haizhou.enterprise.infrastructure.persistence.entity.CaseTimelinePO;
import com.haizhou.enterprise.infrastructure.persistence.entity.DesensitizedCasePO;
import com.haizhou.enterprise.infrastructure.persistence.entity.EnterpriseResponsePO;
import com.haizhou.enterprise.infrastructure.persistence.entity.MediationAgreementPO;
import com.haizhou.enterprise.interfaces.vo.AiAssistVO;
import com.haizhou.enterprise.interfaces.vo.EnterpriseCaseVO;
import com.haizhou.enterprise.interfaces.vo.EvidencePreviewVO;
import com.haizhou.enterprise.interfaces.vo.EvidencePreviewVO.PreviewMeta;
import com.haizhou.enterprise.interfaces.vo.ResponseReceiptVO;
import com.haizhou.enterprise.interfaces.vo.SettlementDocVO;
import com.haizhou.enterprise.interfaces.vo.TimelineNodeVO;
import com.haizhou.enterprise.interfaces.vo.UploadedAttachmentVO;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.springframework.beans.factory.annotation.Autowired;

@Mapper(componentModel = "spring")
public abstract class EnterpriseCaseAssembler {

  private static final DateTimeFormatter TS_MIN = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");
  private static final DateTimeFormatter TS_SEC =
      DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

  @Autowired protected ObjectMapper objectMapper;
  @Autowired protected AiExtensionPort aiExtensionPort;

  @Mapping(target = "submittedAt", expression = "java(formatSeconds(po.getSubmittedAt()))")
  @Mapping(target = "attachments", expression = "java(parseAttachments(po.getAttachmentsJson()))")
  @Mapping(
      target = "confirmedTruthful",
      expression = "java(po.getConfirmedTruthful() != null && po.getConfirmedTruthful() == 1)")
  @Mapping(
      target = "revisionNo",
      expression = "java(po.getRevisionNo() == null ? 1 : po.getRevisionNo())")
  public abstract ResponseReceiptVO toReceiptVO(EnterpriseResponsePO po);

  public EvidencePreviewVO toEvidencePreviewVO(CaseEvidencePO po) {
    PreviewMeta meta = parsePreviewMeta(po.getPreviewMetaJson(), po);
    return new EvidencePreviewVO(
        po.getEvidenceUid(),
        po.getTitle(),
        po.getTypeLabel(),
        po.getCapturedAt(),
        po.getSizeLabel(),
        po.getSummary(),
        meta);
  }

  public List<TimelineNodeVO> toTimelineList(List<CaseTimelinePO> list) {
    List<TimelineNodeVO> nodes = new ArrayList<>();
    for (int i = 0; i < list.size(); i++) {
      CaseTimelinePO po = list.get(i);
      nodes.add(
          new TimelineNodeVO(
              po.getTimelineUid(),
              formatMinutes(po.getEventTime()),
              po.getAction(),
              po.getActor(),
              po.getDetail(),
              i == list.size() - 1));
    }
    return nodes;
  }

  public SettlementDocVO toSettlementDocVO(MediationAgreementPO po) {
    if (po == null) {
      return null;
    }
    return new SettlementDocVO(
        po.getDocNo(),
        formatMinutes(po.getCreatedAt()),
        maskComplainantName(po.getComplainantName()),
        po.getRespondentName(),
        po.getDisputeSummary(),
        parseStringList(po.getTermsJson()),
        po.getRefundAmount(),
        po.getSignedStatus(),
        Integer.valueOf(1).equals(po.getTouristSigned()),
        formatMinutes(po.getTouristSignedAt()));
  }

  public AiAssistVO toAiAssistVO(DesensitizedCasePO po) {
    if (po.getAiExtJson() != null && !po.getAiExtJson().isBlank()) {
      try {
        return objectMapper.readValue(po.getAiExtJson(), AiAssistVO.class);
      } catch (Exception ignored) {
        // Fallback to heuristic AI suggestion
      }
    }
    var suggestion =
        aiExtensionPort.suggestNegotiation(
            po.getCategory(), po.getTitle(), po.getSummary(), po.getClaimAmount());
    return new AiAssistVO(
        suggestion.confidenceLabel(),
        suggestion.summaryPoints(),
        suggestion.suggestedPlan(),
        suggestion.suggestedMinAmount(),
        suggestion.suggestedMaxAmount(),
        suggestion.draftReply(),
        suggestion.state(),
        suggestion.modifiedNote());
  }

  public EnterpriseCaseVO toEnterpriseCaseVO(
      DesensitizedCasePO po,
      List<CaseEvidencePO> evidences,
      List<CaseTimelinePO> timeline,
      EnterpriseResponsePO responsePo,
      MediationAgreementPO agreementPo) {
    boolean responded =
        responsePo != null
            || (po.getEnterpriseResponded() != null && po.getEnterpriseResponded() == 1);
    ResponseStatus responseStatus = responded ? ResponseStatus.SUBMITTED : ResponseStatus.PENDING;
    DeadlineTone tone = DeadlineTone.fromUrgency(po.getUrgency(), po.getStatus());
    String deadlineText =
        CaseStatus.SETTLED.getLabel().equals(po.getStatus())
                || CaseStatus.UNSETTLED.getLabel().equals(po.getStatus())
            ? po.getTimeText()
            : (po.getTimeText() == null || po.getTimeText().isBlank()
                ? "24h 内响应"
                : po.getTimeText());

    return new EnterpriseCaseVO(
        po.getCaseNo(),
        po.getEnterpriseToken(),
        po.getTitle(),
        po.getCategory(),
        po.getRespondentName(),
        po.getDistrict(),
        po.getRespondentAddress(),
        maskComplainantName(po.getComplainantName()),
        po.getComplainantPhoneMasked(),
        po.getIncidentDate() == null ? "" : po.getIncidentDate().toString(),
        formatMinutes(po.getCreatedAt()),
        po.getClaimAmount(),
        po.getStatus(),
        responseStatus.getCode(),
        deadlineText,
        tone.getCode(),
        formatMinutes(po.getDeadlineDueAt()),
        po.getSummary(),
        po.getDemands(),
        po.getEnterpriseResponseSummary(),
        po.getCloseReason(),
        evidences.stream().map(this::toEvidencePreviewVO).toList(),
        toTimelineList(timeline),
        responsePo == null ? null : toReceiptVO(responsePo),
        toAiAssistVO(po),
        toSettlementDocVO(agreementPo),
        po.getVersion() == null ? 0 : po.getVersion());
  }

  protected String formatMinutes(LocalDateTime dt) {
    return dt == null ? "" : dt.format(TS_MIN);
  }

  protected String formatSeconds(LocalDateTime dt) {
    return dt == null ? "" : dt.format(TS_SEC);
  }

  protected List<UploadedAttachmentVO> parseAttachments(String json) {
    if (json == null || json.isBlank()) {
      return List.of();
    }
    try {
      return objectMapper.readValue(json, new TypeReference<>() {});
    } catch (Exception ex) {
      return List.of();
    }
  }

  protected List<String> parseStringList(String json) {
    if (json == null || json.isBlank()) {
      return List.of();
    }
    try {
      return objectMapper.readValue(json, new TypeReference<>() {});
    } catch (Exception ex) {
      return List.of();
    }
  }

  private PreviewMeta parsePreviewMeta(String json, CaseEvidencePO po) {
    if (json != null && !json.isBlank()) {
      try {
        return objectMapper.readValue(json, PreviewMeta.class);
      } catch (Exception ignored) {
        // Fallback metadata
      }
    }
    return new PreviewMeta(
        po.getEvidenceUid(),
        "消费者举证归档",
        po.getTitle(),
        List.of(po.getSummary() == null ? "" : po.getSummary()));
  }

  private String maskComplainantName(String name) {
    if (name == null || name.isBlank()) {
      return "游客";
    }
    if (name.length() == 1) {
      return name;
    }
    return name.charAt(0) + "*".repeat(name.length() - 1);
  }
}
