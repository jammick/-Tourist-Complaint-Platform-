package com.haizhou.enterprise.application.service;

import com.haizhou.enterprise.application.idempotency.IdempotencyAspect;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@ConditionalOnProperty(name = "haizhou.demo.enabled", havingValue = "true")
public class DemoResetService {

  private final JdbcTemplate jdbcTemplate;
  private final IdempotencyAspect idempotencyAspect;

  public DemoResetService(JdbcTemplate jdbcTemplate, IdempotencyAspect idempotencyAspect) {
    this.jdbcTemplate = jdbcTemplate;
    this.idempotencyAspect = idempotencyAspect;
  }

  @Transactional
  public void resetPendingDemoResponses() {
    String pendingCaseFilter =
        "SELECT id FROM t_complaint_case WHERE case_no IN "
            + "('HZ-202612-0002','HZ-202612-0003','HZ-202612-0006','HZ-202612-0010')";
    jdbcTemplate.execute(
        "DELETE FROM t_enterprise_response WHERE case_id IN (" + pendingCaseFilter + ")");
    jdbcTemplate.execute(
        "DELETE FROM t_case_evidence WHERE source_side = 'ENTERPRISE' AND case_id IN ("
            + pendingCaseFilter
            + ")");
    jdbcTemplate.execute(
        "DELETE FROM t_case_timeline WHERE actor_type = 'enterprise' AND case_id IN ("
            + pendingCaseFilter
            + ")");
    jdbcTemplate.execute(
        "UPDATE t_complaint_case SET enterprise_responded = 0, enterprise_response_summary = NULL, "
            + "status = '待受理' WHERE case_no IN ('HZ-202612-0002','HZ-202612-0006')");
    jdbcTemplate.execute(
        "UPDATE t_complaint_case SET enterprise_responded = 0, enterprise_response_summary = NULL, "
            + "status = '处理中' WHERE case_no IN ('HZ-202612-0003','HZ-202612-0010')");
    idempotencyAspect.clearAll();
  }
}
