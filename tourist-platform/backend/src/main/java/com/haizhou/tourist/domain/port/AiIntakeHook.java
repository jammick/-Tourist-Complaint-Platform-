package com.haizhou.tourist.domain.port;

import java.util.List;
import java.util.Optional;

public interface AiIntakeHook {

  /** V1 returns Optional.empty(); V2 unified AI module returns structured pre-fill suggestions. */
  Optional<DraftExtractionResult> extractFromNarrative(String narrative);

  record DraftExtractionResult(
      String title,
      String category,
      String district,
      String respondentName,
      String claimAmount,
      String demands,
      List<String> extractedFields) {}
}
