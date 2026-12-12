package com.haizhou.enterprise.interfaces.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record TerminateNegotiationReq(
    @NotBlank(message = "终止协商理由不能为空") @Size(min = 10, max = 500, message = "终止原因长度需在 10 至 500 字之间")
        String reason) {}
