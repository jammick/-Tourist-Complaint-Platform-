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
    String departmentName,
    String departmentReason,
    String departmentPhone,
    String respondentName,
    String respondentAddress,
    String incidentDate,
    BigDecimal claimAmount,
    String description,
    String demands,
    String complainantName,
    String complainantPhoneMasked,
    List<EvidenceVO> evidences,
    List<TimelineNodeVO> timeline,
    MediationProposalVO mediation,
    CaseEvaluationVO evaluation,
    String transferNote,
    List<String> extractedFields) {}
