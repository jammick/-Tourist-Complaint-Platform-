package com.haizhou.admin.interfaces.assembler;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.haizhou.admin.infrastructure.persistence.entity.AuditLogPO;
import com.haizhou.admin.infrastructure.persistence.entity.CaseEvidencePO;
import com.haizhou.admin.infrastructure.persistence.entity.CaseTimelinePO;
import com.haizhou.admin.infrastructure.persistence.entity.ComplaintCasePO;
import com.haizhou.admin.infrastructure.persistence.entity.MediationAgreementPO;
import com.haizhou.admin.interfaces.vo.AssistRecommendationVO;
import com.haizhou.admin.interfaces.vo.AuditLogVO;
import com.haizhou.admin.interfaces.vo.CaseDetailVO;
import com.haizhou.admin.interfaces.vo.CaseListItemVO;
import com.haizhou.admin.interfaces.vo.EvidenceVO;
import com.haizhou.admin.interfaces.vo.MediationDocVO;
import com.haizhou.admin.interfaces.vo.TimelineEventVO;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;

@Mapper(componentModel = "spring")
public abstract class CaseAssembler {

  private static final DateTimeFormatter TS_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");
  private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd");

  @Autowired protected ObjectMapper objectMapper;

  @Value("${haizhou.security.enterprise-link-base-url:http://localhost:5175/respond}")
  protected String enterpriseLinkBaseUrl;

  @Mapping(target = "id", source = "caseNo")
  @Mapping(target = "assignee", source = "assigneeName")
  @Mapping(target = "createdAt", expression = "java(formatDateTime(po.getCreatedAt()))")
  @Mapping(target = "updatedAt", expression = "java(formatDateTime(po.getUpdatedAt()))")
  @Mapping(target = "enterpriseResponded", expression = "java(isTrue(po.getEnterpriseResponded()))")
  @Mapping(target = "clockPaused", expression = "java(isTrue(po.getClockPaused()))")
  @Mapping(target = "urgentEscalation", expression = "java(isUrgentEscalation(po))")
  @Mapping(target = "remainingHours", expression = "java(safeInt(po.getRemainingHours()))")
  @Mapping(target = "version", expression = "java(safeInt(po.getVersion()))")
  public abstract CaseListItemVO toListItem(ComplaintCasePO po);

  @Mapping(target = "id", source = "evidenceUid")
  @Mapping(target = "uploadedAt", source = "capturedAt")
  public abstract EvidenceVO toEvidenceVO(CaseEvidencePO po);

  @Mapping(target = "id", source = "timelineUid")
  @Mapping(target = "timestamp", expression = "java(formatDateTime(po.getEventTime()))")
  @Mapping(target = "role", source = "actorRole")
  @Mapping(target = "isSystem", expression = "java(isTrue(po.getIsSystem()))")
  public abstract TimelineEventVO toTimelineEventVO(CaseTimelinePO po);

  @Mapping(target = "createdAt", expression = "java(formatDateTime(po.getCreatedAt()))")
  public abstract AuditLogVO toAuditLogVO(AuditLogPO po);

  public MediationDocVO toMediationDocVO(MediationAgreementPO po) {
    if (po == null) {
      return null;
    }
    return new MediationDocVO(
        po.getDocNo(),
        formatDate(po.getCreatedAt()),
        po.getComplainantName(),
        po.getRespondentName(),
        po.getDisputeSummary(),
        parseStringList(po.getTermsJson()),
        po.getRefundAmount(),
        po.getSignedStatus(),
        isTrue(po.getTouristSigned()),
        formatDateTime(po.getTouristSignedAt()),
        po.getVersion());
  }

  public CaseDetailVO toDetailVO(
      ComplaintCasePO po,
      List<CaseEvidencePO> evidences,
      List<CaseTimelinePO> timeline,
      MediationAgreementPO mediation) {
    AssistRecommendationVO assist = parseAssist(po.getAiExtJson(), po);
    Object aiExt = parseJsonObject(po.getAiExtJson());
    return new CaseDetailVO(
        po.getCaseNo(),
        po.getCaseNo(),
        po.getTitle(),
        po.getCategory(),
        po.getStatus(),
        resolveStageIndex(po.getStatus()),
        po.getDistrict(),
        po.getDepartmentName(),
        po.getDepartmentPhone(),
        po.getUrgency(),
        po.getTimeText(),
        safeInt(po.getRemainingHours()),
        isUrgentEscalation(po),
        po.getComplainantName(),
        po.getComplainantPhoneMasked(),
        po.getRespondentName(),
        po.getRespondentType(),
        po.getRespondentAddress(),
        po.getIncidentDate() == null ? "" : po.getIncidentDate().toString(),
        po.getClaimAmount(),
        formatDateTime(po.getCreatedAt()),
        formatDateTime(po.getUpdatedAt()),
        formatDateTime(po.getDeadlineDueAt()),
        po.getAssigneeName(),
        po.getSummary(),
        po.getDescription(),
        po.getDemands(),
        isTrue(po.getEnterpriseResponded()),
        po.getEnterpriseResponseSummary(),
        po.getEnterpriseToken(),
        enterpriseLinkBaseUrl + "/" + po.getEnterpriseToken(),
        isTrue(po.getClockPaused()),
        po.getClockPauseReason(),
        evidences.stream().map(this::toEvidenceVO).toList(),
        timeline.stream().map(this::toTimelineEventVO).toList(),
        assist,
        aiExt,
        toMediationDocVO(mediation),
        safeInt(po.getVersion()));
  }

  protected String formatDateTime(LocalDateTime dt) {
    return dt == null ? null : dt.format(TS_FMT);
  }

  protected String formatDate(LocalDateTime dt) {
    return dt == null ? "" : dt.format(DATE_FMT);
  }

  protected boolean isTrue(Integer val) {
    return val != null && val == 1;
  }

  protected int safeInt(Integer val) {
    return val == null ? 0 : val;
  }

  protected boolean isUrgentEscalation(ComplaintCasePO po) {
    if ("已结案".equals(po.getStatus()) || "已移送".equals(po.getStatus())) {
      return false;
    }
    return "overdue".equals(po.getUrgency()) || "跟团强制购物".equals(po.getCategory());
  }

  protected int resolveStageIndex(String status) {
    if (status == null) {
      return 1;
    }
    return switch (status) {
      case "待受理" -> 1;
      case "处理中" -> 4;
      case "调解中" -> 5;
      case "已移送", "已结案" -> 7;
      default -> 1;
    };
  }

  public AssistRecommendationVO parseAssist(String json, ComplaintCasePO po) {
    if (json != null && !json.isBlank()) {
      try {
        return objectMapper.readValue(json, AssistRecommendationVO.class);
      } catch (Exception ignored) {
        // Fallback to minimal structural placeholder when AI module has not populated yet
      }
    }
    return new AssistRecommendationVO(
        "待AI评估",
        po.getDistrict(),
        "按事发地与经营主体所在地初判归属" + po.getDistrict(),
        po.getCategory(),
        List.of(),
        List.of(),
        "",
        "pending",
        null);
  }

  private Object parseJsonObject(String json) {
    if (json == null || json.isBlank()) {
      return null;
    }
    try {
      return objectMapper.readValue(json, Object.class);
    } catch (Exception ex) {
      return null;
    }
  }

  public List<String> parseStringList(String json) {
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
