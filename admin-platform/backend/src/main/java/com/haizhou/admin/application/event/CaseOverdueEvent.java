package com.haizhou.admin.application.event;

public record CaseOverdueEvent(String caseNo, String district, int remainingHours) {}
