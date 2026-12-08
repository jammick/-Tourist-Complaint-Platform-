package com.haizhou.tourist.infrastructure.ai;

import com.haizhou.tourist.domain.port.AiIntakeHook;
import java.util.Optional;
import org.springframework.stereotype.Component;

@Component
public class NoOpAiIntakeHook implements AiIntakeHook {

  @Override
  public Optional<DraftExtractionResult> extractFromNarrative(String narrative) {
    // V1 defers AI extraction to V2 unified AI module; tourist form works purely manually.
    return Optional.empty();
  }
}
