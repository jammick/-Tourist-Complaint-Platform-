package com.haizhou.tourist.domain.port;

public interface PhoneCryptoPort {

  String encrypt(String plainPhone);

  String mask(String plainPhone);

  String hash(String plainPhone);
}
