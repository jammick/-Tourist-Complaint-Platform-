package com.haizhou.admin.application.service;

import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.support.EncodedResource;
import org.springframework.jdbc.core.ConnectionCallback;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.init.ScriptUtils;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@ConditionalOnProperty(name = "haizhou.demo.enabled", havingValue = "true")
public class DemoResetService {

  private final JdbcTemplate jdbcTemplate;
  private final CacheManager cacheManager;

  public DemoResetService(JdbcTemplate jdbcTemplate, CacheManager cacheManager) {
    this.jdbcTemplate = jdbcTemplate;
    this.cacheManager = cacheManager;
  }

  @Transactional
  public void resetDemoData() {
    jdbcTemplate.execute("DELETE FROM t_audit_log");
    jdbcTemplate.execute("DELETE FROM t_case_evaluation");
    jdbcTemplate.execute("DELETE FROM t_mediation_agreement");
    jdbcTemplate.execute("DELETE FROM t_enterprise_response");
    jdbcTemplate.execute("DELETE FROM t_case_timeline");
    jdbcTemplate.execute("DELETE FROM t_case_evidence");
    jdbcTemplate.execute("DELETE FROM t_complaint_draft");
    jdbcTemplate.execute("DELETE FROM t_complaint_case");
    jdbcTemplate.execute("DELETE FROM t_sys_holiday");

    jdbcTemplate.execute(
        (ConnectionCallback<Void>)
            (Connection conn) -> {
              ScriptUtils.executeSqlScript(
                  conn,
                  new EncodedResource(
                      new ClassPathResource("db/migration/demo/V2__seed_demo_data.sql"),
                      StandardCharsets.UTF_8));
              return null;
            });

    Cache cache = cacheManager.getCache("dashboardOverview");
    if (cache != null) {
      cache.clear();
    }
  }
}
