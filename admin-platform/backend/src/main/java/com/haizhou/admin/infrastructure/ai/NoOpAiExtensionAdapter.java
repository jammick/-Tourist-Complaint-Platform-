package com.haizhou.admin.infrastructure.ai;

import com.haizhou.admin.domain.port.AiExtensionPort;
import java.util.Optional;
import org.springframework.stereotype.Component;

@Component
public class NoOpAiExtensionAdapter implements AiExtensionPort {

  @Override
  public Optional<String> evaluateAssistRecommendation(
      String caseNo, String title, String description) {
    // V1 defers AI inference to unified V2 module; keep extension hook clean and non-blocking.
    return Optional.empty();
  }
}
