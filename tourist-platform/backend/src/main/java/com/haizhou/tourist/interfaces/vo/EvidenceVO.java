package com.haizhou.tourist.interfaces.vo;

public record EvidenceVO(
    String id,
    String title,
    String kind,
    String summary,
    String capturedAt,
    String sizeLabel,
    String storageKey) {}
