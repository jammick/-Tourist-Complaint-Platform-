package com.haizhou.admin.domain.sla;

import com.haizhou.admin.domain.model.UrgencyLevel;

public record SlaEvaluation(
    UrgencyLevel urgency, int remainingHours, String timeText, boolean urgentEscalation) {}
