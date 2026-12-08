package com.haizhou.tourist.interfaces.vo;

public record SmsCodeRespVO(boolean sent, int expiresInSeconds, String demoHint) {}
