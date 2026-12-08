package com.haizhou.tourist.application.service;

import com.haizhou.tourist.application.idempotency.IdempotencyAspect;
import com.haizhou.tourist.infrastructure.persistence.mapper.ComplaintDraftMapper;
import com.haizhou.tourist.infrastructure.security.RateLimitFilter;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@ConditionalOnProperty(name = "haizhou.demo.enabled", havingValue = "true")
public class DemoResetService {

  private final ComplaintDraftMapper draftMapper;
  private final JdbcTemplate jdbcTemplate;
  private final IdempotencyAspect idempotencyAspect;
  private final RateLimitFilter rateLimitFilter;

  public DemoResetService(
      ComplaintDraftMapper draftMapper,
      JdbcTemplate jdbcTemplate,
      IdempotencyAspect idempotencyAspect,
      RateLimitFilter rateLimitFilter) {
    this.draftMapper = draftMapper;
    this.jdbcTemplate = jdbcTemplate;
    this.idempotencyAspect = idempotencyAspect;
    this.rateLimitFilter = rateLimitFilter;
  }

  @Transactional
  public void resetTouristDemoState() {
    draftMapper.physicalDeleteAll();
    jdbcTemplate.execute("DELETE FROM t_case_evaluation");
    idempotencyAspect.clearAll();
    rateLimitFilter.clearCounters();
  }
}
