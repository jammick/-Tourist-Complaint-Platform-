package com.haizhou.tourist.interfaces.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record VerifySmsCodeReq(
    @NotBlank(message = "手机号不能为空") @Pattern(regexp = "^1\\d{10}$", message = "请输入 11 位有效手机号")
        String phone,
    @NotBlank(message = "验证码不能为空") @Pattern(regexp = "^\\d{6}$", message = "验证码需为 6 位数字")
        String code) {}
