package com.haizhou.admin.interfaces.vo;

import java.math.BigDecimal;
import java.util.List;

public record MediationDocVO(
    String docNo,
    String createdAt,
    String complainantName,
    String respondentName,
    String disputeSummary,
    List<String> terms,
    BigDecimal refundAmount,
    String signedStatus,
    boolean touristSigned,
    String touristSignedAt,
    Integer version) {}
