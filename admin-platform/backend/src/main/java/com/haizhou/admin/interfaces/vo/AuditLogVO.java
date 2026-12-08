package com.haizhou.admin.interfaces.vo;

public record AuditLogVO(
    Long id,
    String caseNo,
    String operatorName,
    String operatorRole,
    String actionType,
    String targetType,
    String targetId,
    String detail,
    String clientIp,
    String traceId,
    String createdAt) {}
