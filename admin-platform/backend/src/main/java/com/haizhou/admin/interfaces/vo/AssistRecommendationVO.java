package com.haizhou.admin.interfaces.vo;

import java.util.List;

public record AssistRecommendationVO(
    String confidenceLabel,
    String suggestedDistrict,
    String jurisdictionBasis,
    String categoryTag,
    List<String> summaryPoints,
    List<LawRefVO> lawRefs,
    String draftNotice,
    String state,
    String modifiedNote) {}
