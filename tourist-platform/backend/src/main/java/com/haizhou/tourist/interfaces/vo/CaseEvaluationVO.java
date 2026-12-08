package com.haizhou.tourist.interfaces.vo;

public record CaseEvaluationVO(
    boolean submitted,
    int speedRating,
    int attitudeRating,
    int resultRating,
    String comment,
    String submittedAt,
    boolean reviewRequested,
    String reviewReason,
    String reviewRequestedAt) {}
