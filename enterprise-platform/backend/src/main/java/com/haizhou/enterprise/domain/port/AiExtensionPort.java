package com.haizhou.enterprise.domain.port;

import java.math.BigDecimal;
import java.util.List;

public interface AiExtensionPort {

  AiAssistSuggestion suggestNegotiation(
      String category, String title, String summary, BigDecimal claimAmount);

  record AiAssistSuggestion(
      String confidenceLabel,
      List<String> summaryPoints,
      String suggestedPlan,
      BigDecimal suggestedMinAmount,
      BigDecimal suggestedMaxAmount,
      String draftReply,
      String state,
      String modifiedNote) {}
}
