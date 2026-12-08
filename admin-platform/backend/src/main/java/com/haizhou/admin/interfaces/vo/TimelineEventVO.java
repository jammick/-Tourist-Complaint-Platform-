package com.haizhou.admin.interfaces.vo;

public record TimelineEventVO(
    String id,
    String timestamp,
    String actor,
    String role,
    String action,
    String detail,
    String visibility,
    boolean isSystem) {}
