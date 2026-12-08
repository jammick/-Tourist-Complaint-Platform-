package com.haizhou.tourist.interfaces.dto;

import jakarta.validation.constraints.NotBlank;

public record MediationSignReq(@NotBlank(message = "手写签名内容不能为空") String signatureDataUrl) {}
