package com.haizhou.tourist.application.service;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import com.haizhou.tourist.domain.port.PhoneCryptoPort;
import com.haizhou.tourist.domain.port.SmsProvider;
import com.haizhou.tourist.infrastructure.security.TouristJwtService;
import com.haizhou.tourist.interfaces.advice.BizException;
import com.haizhou.tourist.interfaces.dto.SendSmsCodeReq;
import com.haizhou.tourist.interfaces.dto.VerifySmsCodeReq;
import com.haizhou.tourist.interfaces.vo.SmsCodeRespVO;
import com.haizhou.tourist.interfaces.vo.VerifyTokenRespVO;
import java.time.Duration;
import java.util.concurrent.ThreadLocalRandom;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

@Service
public class AuthAppService {

  private static final String REDIS_SMS_PREFIX = "haizhou:tourist:sms:";
  private static final Duration CODE_TTL = Duration.ofMinutes(5);

  private final SmsProvider smsProvider;
  private final TouristJwtService jwtService;
  private final PhoneCryptoPort phoneCryptoPort;
  private final StringRedisTemplate redisTemplate;
  private final boolean demoEnabled;
  private final String demoCode;
  private final long jwtTtlSeconds;

  private final Cache<String, String> codeCache =
      Caffeine.newBuilder().expireAfterWrite(CODE_TTL).maximumSize(10_000).build();

  public AuthAppService(
      SmsProvider smsProvider,
      TouristJwtService jwtService,
      PhoneCryptoPort phoneCryptoPort,
      ObjectProvider<StringRedisTemplate> redisProvider,
      @Value("${haizhou.demo.enabled:false}") boolean demoEnabled,
      @Value("${haizhou.sms.demo-code:123456}") String demoCode,
      @Value("${haizhou.security.jwt-ttl-seconds:7200}") long jwtTtlSeconds) {
    this.smsProvider = smsProvider;
    this.jwtService = jwtService;
    this.phoneCryptoPort = phoneCryptoPort;
    this.redisTemplate = redisProvider.getIfAvailable();
    this.demoEnabled = demoEnabled;
    this.demoCode = demoCode;
    this.jwtTtlSeconds = jwtTtlSeconds;
  }

  public SmsCodeRespVO sendSmsCode(SendSmsCodeReq req) {
    String code =
        demoEnabled
            ? demoCode
            : String.format("%06d", ThreadLocalRandom.current().nextInt(100000, 1000000));
    storeCode(req.phone(), code);
    smsProvider.sendVerificationCode(req.phone(), code);
    return new SmsCodeRespVO(true, 300, demoEnabled ? demoCode : null);
  }

  public VerifyTokenRespVO verifySmsCode(VerifySmsCodeReq req) {
    String cached = readCode(req.phone());
    boolean matched = cached != null && cached.equals(req.code());
    if (!matched && demoEnabled && demoCode.equals(req.code())) {
      matched = true;
    }
    if (!matched) {
      throw new BizException("T-4011", 401, "短信验证码错误或已过期");
    }
    deleteCode(req.phone());
    String token = jwtService.issueToken(req.phone());
    return new VerifyTokenRespVO(token, jwtTtlSeconds, phoneCryptoPort.mask(req.phone()));
  }

  private void storeCode(String phone, String code) {
    if (redisTemplate != null) {
      redisTemplate.opsForValue().set(REDIS_SMS_PREFIX + phone, code, CODE_TTL);
    } else {
      codeCache.put(phone, code);
    }
  }

  private String readCode(String phone) {
    if (redisTemplate != null) {
      return redisTemplate.opsForValue().get(REDIS_SMS_PREFIX + phone);
    }
    return codeCache.getIfPresent(phone);
  }

  private void deleteCode(String phone) {
    if (redisTemplate != null) {
      redisTemplate.delete(REDIS_SMS_PREFIX + phone);
    } else {
      codeCache.invalidate(phone);
    }
  }
}
