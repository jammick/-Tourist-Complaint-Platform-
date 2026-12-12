package com.haizhou.enterprise.interfaces.vo;

import java.math.BigDecimal;
import java.util.List;

public record EnterpriseCaseVO(
    String id,
    String token,
    String title,
    String category,
    String enterpriseName,
    String district,
    String respondentAddress,
    String complainantName,
    String complainantPhoneMasked,
    String incidentDate,
    String submittedAt,
    BigDecimal claimAmount,
    String status,
    String responseStatus,
    String deadlineText,
    String deadlineTone,
    String deadlineDueAt,
    String complaintSummary,
    String complainantDemand,
    String enterpriseResponseSummary,
    String closeReason,
    List<EvidencePreviewVO> evidences,
    List<TimelineNodeVO> timeline,
    ResponseReceiptVO receipt,
    AiAssistVO aiAssist,
    SettlementDocVO settlementDoc,
    int version) {}
