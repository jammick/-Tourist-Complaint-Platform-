package com.haizhou.admin.domain.port;

public interface PhoneCryptoPort {

  String encrypt(String plainPhone);

  String decrypt(String encryptedPhone);

  String mask(String plainPhone);

  String hash(String plainPhone);
}
