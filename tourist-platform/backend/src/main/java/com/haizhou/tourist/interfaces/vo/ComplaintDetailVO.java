package com.haizhou.tourist.interfaces.vo;

import java.math.BigDecimal;
import java.util.List;

public record ComplaintDetailVO(
    String id,
    String title,
    String category,
    String status,
    TimeInfoVO timeInfo,
    String createdAt,
    String updatedAt,
    String district,
    String respondentName,
    String respondentAddress,
    String incidentDate,
    BigDecimal claimAmount,
    String description,
    String demands,
    String complainantName,
    String complainantPhoneMasked,
    String enterpriseResponseSummary,
    String closeReason,
    List<EvidenceVO> evidences,
    List<TimelineNodeVO> timeline,
    MediationProposalVO mediation,
    CaseEvaluationVO evaluation,
    List<String> extractedFields) {}
