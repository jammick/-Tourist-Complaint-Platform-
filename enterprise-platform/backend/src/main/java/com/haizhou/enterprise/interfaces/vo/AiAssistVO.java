package com.haizhou.enterprise.interfaces.vo;

import java.math.BigDecimal;
import java.util.List;

public record AiAssistVO(
    String confidenceLabel,
    List<String> summaryPoints,
    String suggestedPlan,
    BigDecimal suggestedMinAmount,
    BigDecimal suggestedMaxAmount,
    String draftReply,
    String state,
    String modifiedNote) {}
