package com.haizhou.tourist.interfaces.vo;

import java.util.List;

public record DraftVO(
    int step,
    String narrative,
    String title,
    String category,
    String district,
    String respondentName,
    String incidentDate,
    String claimAmount,
    String demands,
    String complainantName,
    String complainantPhoneMasked,
    List<EvidenceVO> evidences,
    boolean consentChecked,
    List<String> extractedFields,
    String updatedAt) {}
