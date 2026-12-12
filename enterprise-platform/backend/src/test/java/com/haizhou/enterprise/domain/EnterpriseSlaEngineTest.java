package com.haizhou.enterprise.domain;

import static org.assertj.core.api.Assertions.assertThat;

import com.haizhou.enterprise.domain.model.CaseStatus;
import com.haizhou.enterprise.domain.policy.EnterpriseSlaEngine;
import java.time.LocalDateTime;
import org.junit.jupiter.api.Test;

class EnterpriseSlaEngineTest {

  private final EnterpriseSlaEngine slaEngine = new EnterpriseSlaEngine();

  @Test
  void shouldEvaluate24HourResponseAnd7DayNegotiationSla() {
    LocalDateTime now = LocalDateTime.of(2026, 12, 12, 12, 0);

    var normalPending = slaEngine.evaluate(CaseStatus.PENDING, now.plusHours(18), now);
    assertThat(normalPending.urgency()).isEqualTo("normal");
    assertThat(normalPending.timeText()).contains("18 时");

    var nearDuePending = slaEngine.evaluate(CaseStatus.PENDING, now.plusHours(3), now);
    assertThat(nearDuePending.urgency()).isEqualTo("near_due");

    var overduePending = slaEngine.evaluate(CaseStatus.PENDING, now.minusHours(2), now);
    assertThat(overduePending.urgency()).isEqualTo("overdue");

    var negotiating = slaEngine.evaluate(CaseStatus.NEGOTIATING, now.plusDays(5), now);
    assertThat(negotiating.urgency()).isEqualTo("normal");
    assertThat(negotiating.timeText()).contains("5 天");

    var settled = slaEngine.evaluate(CaseStatus.SETTLED, now, now);
    assertThat(settled.urgency()).isEqualTo("completed");
    assertThat(settled.timeText()).isEqualTo("已达成和解");
  }
}
