package com.haizhou.admin.interfaces.vo;

public record EvidenceVO(
    String id,
    String title,
    String typeLabel,
    String uploadedAt,
    String summary,
    String kind,
    String sourceSide) {}
