package com.haizhou.enterprise.interfaces.vo;

import java.math.BigDecimal;
import java.util.List;

public record SettlementDocVO(
    String docNo,
    String createdAt,
    String complainantName,
    String respondentName,
    String disputeSummary,
    List<String> terms,
    BigDecimal refundAmount,
    String signedStatus,
    boolean touristSigned,
    String touristSignedAt) {}
