package com.haizhou.tourist.infrastructure.security;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.Duration;
import java.util.concurrent.atomic.AtomicInteger;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
public class RateLimitFilter extends OncePerRequestFilter {

  private static final String REDIS_PREFIX = "haizhou:tourist:rl:";
  private static final Duration WINDOW = Duration.ofMinutes(1);

  private final int smsMaxPerMinute;
  private final int submitMaxPerMinute;
  private final StringRedisTemplate redisTemplate;
  private final Cache<String, AtomicInteger> counters =
      Caffeine.newBuilder().expireAfterWrite(WINDOW).maximumSize(10_000).build();

  public RateLimitFilter(
      ObjectProvider<StringRedisTemplate> redisProvider,
      @Value("${haizhou.rate-limit.sms-max-per-minute:5}") int smsMaxPerMinute,
      @Value("${haizhou.rate-limit.submit-max-per-minute:10}") int submitMaxPerMinute) {
    this.redisTemplate = redisProvider.getIfAvailable();
    this.smsMaxPerMinute = smsMaxPerMinute;
    this.submitMaxPerMinute = submitMaxPerMinute;
  }

  @Override
  protected void doFilterInternal(
      HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
      throws ServletException, IOException {
    if (!"POST".equalsIgnoreCase(request.getMethod())) {
      filterChain.doFilter(request, response);
      return;
    }
    String uri = request.getRequestURI();
    int limit = -1;
    if ("/api/v1/tourist/auth/sms-code".equals(uri)) {
      limit = smsMaxPerMinute;
    } else if ("/api/v1/tourist/complaints".equals(uri)) {
      limit = submitMaxPerMinute;
    }
    if (limit > 0) {
      String key = resolveIp(request) + ":" + uri;
      long currentCount = incrementCounter(key);
      if (currentCount > limit) {
        response.setStatus(429);
        response.setContentType("application/json;charset=UTF-8");
        response
            .getWriter()
            .write("{\"code\":\"T-4291\",\"message\":\"请求过于频繁，请稍后再试\",\"data\":null}");
        return;
      }
    }
    filterChain.doFilter(request, response);
  }

  private long incrementCounter(String key) {
    if (redisTemplate != null) {
      String redisKey = REDIS_PREFIX + key;
      Long count = redisTemplate.opsForValue().increment(redisKey);
      if (count != null && count == 1L) {
        redisTemplate.expire(redisKey, WINDOW);
      }
      return count == null ? 1L : count;
    }
    AtomicInteger counter = counters.get(key, k -> new AtomicInteger(0));
    return counter.incrementAndGet();
  }

  public void clearCounters() {
    counters.invalidateAll();
  }

  private String resolveIp(HttpServletRequest request) {
    String forwarded = request.getHeader("X-Forwarded-For");
    if (forwarded != null && !forwarded.isBlank()) {
      return forwarded.split(",")[0].trim();
    }
    return request.getRemoteAddr();
  }
}
