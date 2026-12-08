package com.haizhou.admin.interfaces.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record AiDecisionReq(
    @NotBlank(message = "人工决策不能为空")
        @Pattern(regexp = "accept|modify|ignore", message = "决策仅支持 accept、modify、ignore")
        String decision,
    String modifiedNote) {}
