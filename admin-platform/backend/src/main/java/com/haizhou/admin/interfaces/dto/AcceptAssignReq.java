package com.haizhou.admin.interfaces.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record AcceptAssignReq(
    @NotBlank(message = "管辖区县不能为空") String district,
    @NotBlank(message = "承办员不能为空") String assignee,
    @NotNull(message = "版本号不能为空") Integer version) {}
