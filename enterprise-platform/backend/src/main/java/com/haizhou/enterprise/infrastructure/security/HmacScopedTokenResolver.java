package com.haizhou.enterprise.infrastructure.security;

import com.haizhou.enterprise.domain.port.TokenResolver;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Base64;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public class HmacScopedTokenResolver implements TokenResolver {

  private static final Pattern DEMO_PATTERN = Pattern.compile("^demo-(HZ-[A-Za-z0-9\\-]+)$");
  private static final Pattern HMAC_PATTERN =
      Pattern.compile("^hz-(HZ-[A-Za-z0-9\\-]+)-([A-Za-z0-9_\\-]{16})$");

  private final byte[] secretBytes;
  private final boolean demoEnabled;

  public HmacScopedTokenResolver(
      @Value("${haizhou.security.enterprise-token-secret}") String secret,
      @Value("${haizhou.demo.enabled:false}") boolean demoEnabled) {
    this.secretBytes = secret.getBytes(StandardCharsets.UTF_8);
    this.demoEnabled = demoEnabled;
  }

  @Override
  public Optional<ResolvedScope> resolve(String token) {
    if (token == null || token.isBlank()) {
      return Optional.empty();
    }
    String trimmed = token.trim();
    if (demoEnabled) {
      Matcher demoMatcher = DEMO_PATTERN.matcher(trimmed);
      if (demoMatcher.matches()) {
        return Optional.of(new ResolvedScope(trimmed, demoMatcher.group(1), true));
      }
    }
    Matcher hmacMatcher = HMAC_PATTERN.matcher(trimmed);
    if (hmacMatcher.matches()) {
      String caseNo = hmacMatcher.group(1);
      String providedSig = hmacMatcher.group(2);
      String expectedSig = hmac(caseNo);
      if (MessageDigest.isEqual(
          expectedSig.getBytes(StandardCharsets.UTF_8),
          providedSig.getBytes(StandardCharsets.UTF_8))) {
        return Optional.of(new ResolvedScope(trimmed, caseNo, false));
      }
    }
    return Optional.empty();
  }

  public String sign(String caseNo) {
    if (demoEnabled) {
      return "demo-" + caseNo;
    }
    return "hz-" + caseNo + "-" + hmac(caseNo);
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
