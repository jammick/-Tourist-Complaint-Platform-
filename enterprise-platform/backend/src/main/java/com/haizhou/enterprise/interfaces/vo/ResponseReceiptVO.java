package com.haizhou.enterprise.interfaces.vo;

import java.math.BigDecimal;
import java.util.List;

public record ResponseReceiptVO(
    String receiptNo,
    String submittedAt,
    String statement,
    String settlementPlan,
    BigDecimal proposedAmount,
    List<UploadedAttachmentVO> attachments,
    String responderUnit,
    boolean confirmedTruthful,
    int revisionNo) {}
