package com.haizhou.admin.application.event;

public record CaseTransitionedEvent(String caseNo, String fromStatus, String toStatus) {}
