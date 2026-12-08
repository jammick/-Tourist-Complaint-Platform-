package com.haizhou.admin.interfaces.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record TransitionReq(
    @NotBlank(message = "目标状态不能为空") String nextStatus,
    @NotBlank(message = "操作名称不能为空") String actionLabel,
    String reason,
    @NotNull(message = "版本号不能为空") Integer version) {}
