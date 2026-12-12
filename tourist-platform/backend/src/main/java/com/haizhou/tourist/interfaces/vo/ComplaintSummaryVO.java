package com.haizhou.tourist.interfaces.vo;

import java.math.BigDecimal;

public record ComplaintSummaryVO(
    String id,
    String title,
    String category,
    String status,
    TimeInfoVO timeInfo,
    String createdAt,
    String updatedAt,
    String district,
    String respondentName,
    BigDecimal claimAmount,
    String complainantName,
    String complainantPhoneMasked,
    String enterpriseResponseSummary) {}
