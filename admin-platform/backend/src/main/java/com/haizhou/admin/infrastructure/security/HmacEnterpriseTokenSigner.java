package com.haizhou.admin.infrastructure.security;

import com.haizhou.admin.domain.port.EnterpriseTokenSigner;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Base64;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public class HmacEnterpriseTokenSigner implements EnterpriseTokenSigner {

  private final byte[] secretBytes;
  private final boolean demoEnabled;

  public HmacEnterpriseTokenSigner(
      @Value("${haizhou.security.enterprise-token-secret}") String secret,
      @Value("${haizhou.demo.enabled:false}") boolean demoEnabled) {
    this.secretBytes = secret.getBytes(StandardCharsets.UTF_8);
    this.demoEnabled = demoEnabled;
  }

  @Override
  public String sign(String caseNo) {
    if (demoEnabled) {
      return "demo-" + caseNo;
    }
    String signature = hmac(caseNo);
    return "hz-" + caseNo + "-" + signature;
  }

  @Override
  public boolean verify(String token, String expectedCaseNo) {
    if (token == null || expectedCaseNo == null) {
      return false;
    }
    if (demoEnabled && ("demo-" + expectedCaseNo).equals(token)) {
      return true;
    }
    String expected = "hz-" + expectedCaseNo + "-" + hmac(expectedCaseNo);
    return MessageDigest.isEqual(
        expected.getBytes(StandardCharsets.UTF_8), token.getBytes(StandardCharsets.UTF_8));
  }

  private String hmac(String payload) {
    try {
      Mac mac = Mac.getInstance("HmacSHA256");
      mac.init(new SecretKeySpec(secretBytes, "HmacSHA256"));
      byte[] raw = mac.doFinal(payload.getBytes(StandardCharsets.UTF_8));
      return Base64.getUrlEncoder().withoutPadding().encodeToString(raw).substring(0, 16);
    } catch (Exception ex) {
      throw new IllegalStateException("HMAC 计算失败", ex);
    }
  }
}
