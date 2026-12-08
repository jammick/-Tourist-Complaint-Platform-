package com.haizhou.admin.domain.port;

import java.util.Optional;

public interface AiExtensionPort {

  /**
   * V1 returns Optional.empty(); V2 unified AI module can provide updated AssistRecommendation
   * JSON.
   */
  Optional<String> evaluateAssistRecommendation(String caseNo, String title, String description);
}
