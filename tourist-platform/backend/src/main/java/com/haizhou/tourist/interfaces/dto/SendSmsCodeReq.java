package com.haizhou.tourist.interfaces.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record SendSmsCodeReq(
    @NotBlank(message = "手机号不能为空") @Pattern(regexp = "^1\\d{10}$", message = "请输入 11 位有效手机号")
        String phone) {}
