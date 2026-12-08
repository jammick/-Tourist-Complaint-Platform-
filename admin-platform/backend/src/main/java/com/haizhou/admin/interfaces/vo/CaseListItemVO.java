package com.haizhou.admin.interfaces.vo;

import java.math.BigDecimal;

public record CaseListItemVO(
    String id,
    String caseNo,
    String title,
    String category,
    String status,
    String district,
    String urgency,
    String timeText,
    int remainingHours,
    String complainantName,
    String complainantPhoneMasked,
    String respondentName,
    String respondentType,
    BigDecimal claimAmount,
    String createdAt,
    String updatedAt,
    String assignee,
    String summary,
    boolean enterpriseResponded,
    boolean clockPaused,
    boolean urgentEscalation,
    int version) {}
