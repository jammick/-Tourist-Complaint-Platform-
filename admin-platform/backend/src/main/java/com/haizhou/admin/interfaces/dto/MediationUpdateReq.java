package com.haizhou.admin.interfaces.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.util.List;

public record MediationUpdateReq(
    @NotNull(message = "退赔金额不能为空") @DecimalMin(value = "0.00", message = "退赔金额不能为负数")
        BigDecimal refundAmount,
    List<String> terms,
    @NotNull(message = "版本号不能为空") Integer version) {}
