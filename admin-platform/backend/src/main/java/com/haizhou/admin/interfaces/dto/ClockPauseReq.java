package com.haizhou.admin.interfaces.dto;

import jakarta.validation.constraints.NotNull;

public record ClockPauseReq(String reason, @NotNull(message = "版本号不能为空") Integer version) {}
