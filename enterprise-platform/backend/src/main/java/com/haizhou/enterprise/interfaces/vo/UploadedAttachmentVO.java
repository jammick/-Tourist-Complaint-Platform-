package com.haizhou.enterprise.interfaces.vo;

public record UploadedAttachmentVO(
    String id,
    String name,
    String sizeLabel,
    String uploadedAt,
    String mimeHint,
    String storageKey) {}
