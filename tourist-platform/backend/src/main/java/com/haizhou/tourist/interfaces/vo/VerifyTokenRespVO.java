package com.haizhou.tourist.interfaces.vo;

public record VerifyTokenRespVO(String accessToken, long expiresInSeconds, String phoneMasked) {}
