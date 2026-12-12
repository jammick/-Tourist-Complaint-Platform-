package com.haizhou.tourist.interfaces.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RejectNegotiationReq(
    @NotBlank(message = "请填写拒绝或结束协商的原因") @Size(min = 5, max = 500, message = "原因说明至少 5 个字")
        String reason) {}
