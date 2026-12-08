package com.haizhou.tourist.interfaces.vo;

import java.math.BigDecimal;

public record MediationProposalVO(
    String docNo,
    String createdAt,
    String summary,
    BigDecimal refundAmount,
    String commitment,
    boolean signed,
    String signedAt,
    String signatureDataUrl) {}
