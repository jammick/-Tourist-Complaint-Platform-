package com.haizhou.tourist.interfaces.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ReviewRequestReq(
    @NotBlank(message = "复核理由不能为空") @Size(min = 6, max = 500, message = "复核理由需至少 6 个字且不超过 500 字")
        String reviewReason) {}
