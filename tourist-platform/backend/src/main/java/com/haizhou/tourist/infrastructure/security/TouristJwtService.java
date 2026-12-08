package com.haizhou.tourist.infrastructure.security;

import com.haizhou.tourist.domain.exception.DomainRuleException;
import com.haizhou.tourist.domain.port.PhoneCryptoPort;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Date;
import javax.crypto.SecretKey;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class TouristJwtService {

  private final SecretKey key;
  private final long ttlSeconds;
  private final PhoneCryptoPort phoneCryptoPort;

  public TouristJwtService(
      @Value("${haizhou.security.jwt-secret}") String secret,
      @Value("${haizhou.security.jwt-ttl-seconds:7200}") long ttlSeconds,
      PhoneCryptoPort phoneCryptoPort) {
    this.key = Keys.hmacShaKeyFor(sha256(secret));
    this.ttlSeconds = ttlSeconds;
    this.phoneCryptoPort = phoneCryptoPort;
  }

  public String issueToken(String phone) {
    Instant now = Instant.now();
    Instant exp = now.plusSeconds(ttlSeconds);
    return Jwts.builder()
        .subject(phone)
        .claim("phoneMasked", phoneCryptoPort.mask(phone))
        .issuedAt(Date.from(now))
        .expiration(Date.from(exp))
        .signWith(key)
        .compact();
  }

  public TouristPrincipal parseToken(String token) {
    try {
      Claims claims = Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload();
      String phone = claims.getSubject();
      String masked = claims.get("phoneMasked", String.class);
      return new TouristPrincipal(phone, masked != null ? masked : phoneCryptoPort.mask(phone));
    } catch (Exception ex) {
      throw new DomainRuleException("T-4011", 401, "游客登录态无效或已过期，请重新验证手机号");
    }
  }

  private static byte[] sha256(String raw) {
    try {
      return MessageDigest.getInstance("SHA-256").digest(raw.getBytes(StandardCharsets.UTF_8));
    } catch (Exception ex) {
      throw new IllegalStateException(ex);
    }
  }
}
