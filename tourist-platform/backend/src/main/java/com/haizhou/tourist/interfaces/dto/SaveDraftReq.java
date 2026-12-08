package com.haizhou.tourist.interfaces.dto;

import com.haizhou.tourist.interfaces.vo.EvidenceVO;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import java.util.List;

public record SaveDraftReq(
    @Min(value = 1, message = "步骤不能小于 1") @Max(value = 3, message = "步骤不能大于 3") int step,
    String narrative,
    String title,
    String category,
    String district,
    String respondentName,
    String incidentDate,
    String claimAmount,
    String demands,
    String complainantName,
    String complainantPhone,
    List<EvidenceVO> evidences,
    boolean consentChecked,
    List<String> extractedFields) {}
