package com.haizhou.enterprise.interfaces.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record AiDecisionReq(
    @NotBlank(message = "决策状态不能为空")
        @Pattern(
            regexp = "accepted|modified|ignored",
            message = "决策状态仅允许 accepted / modified / ignored")
        String decision,
    String modifiedNote) {}
