package com.haizhou.admin.infrastructure.security;

import com.haizhou.admin.domain.exception.DomainRuleException;
import com.haizhou.admin.domain.port.PhoneCryptoPort;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HexFormat;
import javax.crypto.Cipher;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public class AesGcmPhoneCryptoAdapter implements PhoneCryptoPort {

  private static final String PREFIX = "v1:";
  private static final int IV_LENGTH = 12;
  private static final int TAG_BITS = 128;

  private final SecretKey aesKey;
  private final String hashSalt;
  private final SecureRandom secureRandom = new SecureRandom();

  public AesGcmPhoneCryptoAdapter(
      @Value("${haizhou.security.phone-aes-key}") String aesKeySeed,
      @Value("${haizhou.security.phone-hash-salt}") String hashSalt) {
    this.aesKey = new SecretKeySpec(sha256Bytes(aesKeySeed), "AES");
    this.hashSalt = hashSalt;
  }

  @Override
  public String encrypt(String plainPhone) {
    if (plainPhone == null || plainPhone.isBlank()) {
      throw new DomainRuleException("A-4001", 400, "手机号不能为空");
    }
    try {
      byte[] iv = new byte[IV_LENGTH];
      secureRandom.nextBytes(iv);
      Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
      cipher.init(Cipher.ENCRYPT_MODE, aesKey, new GCMParameterSpec(TAG_BITS, iv));
      byte[] encrypted = cipher.doFinal(plainPhone.trim().getBytes(StandardCharsets.UTF_8));
      ByteBuffer buffer = ByteBuffer.allocate(iv.length + encrypted.length);
      buffer.put(iv);
      buffer.put(encrypted);
      return PREFIX + Base64.getEncoder().encodeToString(buffer.array());
    } catch (Exception ex) {
      throw new IllegalStateException("手机号加密失败", ex);
    }
  }

  @Override
  public String decrypt(String encryptedPhone) {
    if (encryptedPhone == null || !encryptedPhone.startsWith(PREFIX)) {
      throw new DomainRuleException("S-5000", 500, "手机号密文格式非法");
    }
    try {
      byte[] payload = Base64.getDecoder().decode(encryptedPhone.substring(PREFIX.length()));
      ByteBuffer buffer = ByteBuffer.wrap(payload);
      byte[] iv = new byte[IV_LENGTH];
      buffer.get(iv);
      byte[] cipherText = new byte[buffer.remaining()];
      buffer.get(cipherText);
      Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
      cipher.init(Cipher.DECRYPT_MODE, aesKey, new GCMParameterSpec(TAG_BITS, iv));
      byte[] plain = cipher.doFinal(cipherText);
      return new String(plain, StandardCharsets.UTF_8);
    } catch (Exception ex) {
      throw new IllegalStateException("手机号解密失败", ex);
    }
  }

  @Override
  public String mask(String plainPhone) {
    if (plainPhone == null) {
      return "";
    }
    String digits = plainPhone.replaceAll("\\D", "");
    if (digits.length() == 11) {
      return digits.substring(0, 3) + "****" + digits.substring(7);
    }
    if (digits.length() >= 7) {
      return digits.substring(0, 3) + "****" + digits.substring(digits.length() - 2);
    }
    return plainPhone;
  }

  @Override
  public String hash(String plainPhone) {
    String normalized = plainPhone == null ? "" : plainPhone.replaceAll("\\D", "");
    return HexFormat.of().formatHex(sha256Bytes(hashSalt + ":" + normalized));
  }

  private static byte[] sha256Bytes(String value) {
    try {
      return MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8));
    } catch (Exception ex) {
      throw new IllegalStateException(ex);
    }
  }
}
