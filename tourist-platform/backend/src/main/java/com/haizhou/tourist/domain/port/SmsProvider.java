package com.haizhou.tourist.domain.port;

public interface SmsProvider {

  void sendVerificationCode(String phone, String code);
}
