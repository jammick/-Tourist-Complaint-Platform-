package com.haizhou.enterprise.application.idempotency;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import com.haizhou.enterprise.infrastructure.security.EnterprisePrincipal;
import com.haizhou.enterprise.interfaces.advice.BizException;
import com.haizhou.enterprise.interfaces.vo.Result;
import jakarta.servlet.http.HttpServletRequest;
import java.time.Duration;
import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

@Aspect
@Component
public class IdempotencyAspect {

  private static final String HEADER_KEY = "Idempotency-Key";
  private static final String REDIS_PREFIX = "haizhou:enterprise:idem:";
  private static final String IN_FLIGHT_MARKER = "__IN_FLIGHT__";
  private static final Object IN_FLIGHT = new Object();
  private static final Duration TTL = Duration.ofMinutes(10);

  private final StringRedisTemplate redisTemplate;
  private final ObjectMapper objectMapper;
  private final Cache<String, Object> store =
      Caffeine.newBuilder().expireAfterWrite(TTL).maximumSize(10_000).build();

  public IdempotencyAspect(
      ObjectProvider<StringRedisTemplate> redisProvider, ObjectMapper objectMapper) {
    this.redisTemplate = redisProvider.getIfAvailable();
    this.objectMapper = objectMapper;
  }

  @Around("@annotation(com.haizhou.enterprise.application.idempotency.Idempotent)")
  public Object enforceIdempotency(ProceedingJoinPoint pjp) throws Throwable {
    RequestContext ctx = resolveRequestContext();
    if (ctx == null) {
      return pjp.proceed();
    }
    String cacheKey =
        pjp.getSignature().toShortString()
            + ":"
            + ctx.method()
            + ":"
            + ctx.uri()
            + ":"
            + ctx.principalKey()
            + ":"
            + ctx.idempotencyKey();
    if (redisTemplate != null) {
      return enforceWithRedis(pjp, REDIS_PREFIX + cacheKey);
    }
    return enforceWithCaffeine(pjp, cacheKey);
  }

  private Object enforceWithCaffeine(ProceedingJoinPoint pjp, String cacheKey) throws Throwable {
    Object existing = store.asMap().putIfAbsent(cacheKey, IN_FLIGHT);
    if (existing != null) {
      if (existing == IN_FLIGHT) {
        throw new BizException("E-4091", 409, "请求正在处理中，请勿重复提交");
      }
      return existing;
    }
    try {
      Object result = pjp.proceed();
      if (result != null) {
        store.put(cacheKey, result);
      } else {
        store.invalidate(cacheKey);
      }
      return result;
    } catch (Throwable ex) {
      store.invalidate(cacheKey);
      throw ex;
    }
  }

  private Object enforceWithRedis(ProceedingJoinPoint pjp, String redisKey) throws Throwable {
    Boolean acquired = redisTemplate.opsForValue().setIfAbsent(redisKey, IN_FLIGHT_MARKER, TTL);
    if (Boolean.FALSE.equals(acquired)) {
      String cached = redisTemplate.opsForValue().get(redisKey);
      if (cached == null || IN_FLIGHT_MARKER.equals(cached)) {
        throw new BizException("E-4091", 409, "请求正在处理中，请勿重复提交");
      }
      return objectMapper.readValue(cached, Result.class);
    }
    try {
      Object result = pjp.proceed();
      if (result != null) {
        redisTemplate.opsForValue().set(redisKey, objectMapper.writeValueAsString(result), TTL);
      } else {
        redisTemplate.delete(redisKey);
      }
      return result;
    } catch (Throwable ex) {
      redisTemplate.delete(redisKey);
      throw ex;
    }
  }

  public void clearAll() {
    store.invalidateAll();
  }

  private RequestContext resolveRequestContext() {
    if (RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes attrs) {
      HttpServletRequest req = attrs.getRequest();
      String val = req.getHeader(HEADER_KEY);
      if (val != null && !val.isBlank()) {
        return new RequestContext(
            req.getMethod(), req.getRequestURI(), resolvePrincipalKey(), val.trim());
      }
    }
    return null;
  }

  private String resolvePrincipalKey() {
    Authentication auth = SecurityContextHolder.getContext().getAuthentication();
    if (auth != null && auth.getPrincipal() instanceof EnterprisePrincipal principal) {
      return principal.scopedCaseNo() == null ? "demo" : principal.scopedCaseNo();
    }
    return "anon";
  }

  private record RequestContext(
      String method, String uri, String principalKey, String idempotencyKey) {}
}
