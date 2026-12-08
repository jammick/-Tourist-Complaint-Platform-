package com.haizhou.admin.domain;

import static org.assertj.core.api.Assertions.assertThat;

import com.haizhou.admin.domain.model.CaseStatus;
import com.haizhou.admin.domain.model.UrgencyLevel;
import com.haizhou.admin.domain.sla.CaseSlaEngine;
import com.haizhou.admin.domain.sla.HolidayCalendar;
import com.haizhou.admin.domain.sla.SlaEvaluation;
import com.haizhou.admin.domain.sla.WorkingDayCalculator;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Set;
import org.junit.jupiter.api.Test;

class CaseSlaEngineTest {

  private final WorkingDayCalculator calculator = new WorkingDayCalculator();
  private final CaseSlaEngine slaEngine = new CaseSlaEngine(calculator);

  @Test
  void shouldSkipWeekendsAndHolidaysWhenAddingTwoWorkingDays() {
    // 2026-12-04 is Friday; Sat 12-05 and Sun 12-06 skipped -> Tue 12-08
    HolidayCalendar calendar =
        HolidayCalendar.of(Set.of(LocalDate.of(2026, 12, 7)), Set.of(LocalDate.of(2026, 12, 5)));
    LocalDateTime submitted = LocalDateTime.of(2026, 12, 4, 15, 30);
    // 12-05 (explicit workday = +1), 12-06 (Sun skip), 12-07 (holiday skip), 12-08 (Tue = +2)
    LocalDateTime due = slaEngine.calculateAcceptanceDeadline(submitted, calendar);
    assertThat(due).isEqualTo(LocalDateTime.of(2026, 12, 8, 15, 30));
  }

  @Test
  void shouldExtendDeadlineOnMultiplePauseAndResumeCycles() {
    LocalDateTime accepted = LocalDateTime.of(2026, 12, 1, 10, 0);
    LocalDateTime initialDue = slaEngine.calculateDispositionDeadline(accepted);
    assertThat(initialDue).isEqualTo(LocalDateTime.of(2027, 1, 30, 10, 0));

    var firstResume =
        slaEngine.resumeClock(
            initialDue,
            LocalDateTime.of(2026, 12, 5, 10, 0),
            LocalDateTime.of(2026, 12, 7, 10, 0),
            0L);
    assertThat(firstResume.extendedDueAt()).isEqualTo(LocalDateTime.of(2027, 2, 1, 10, 0));
    assertThat(firstResume.totalPausedSeconds()).isEqualTo(2L * 86400L);

    var secondResume =
        slaEngine.resumeClock(
            firstResume.extendedDueAt(),
            LocalDateTime.of(2026, 12, 10, 10, 0),
            LocalDateTime.of(2026, 12, 11, 10, 0),
            firstResume.totalPausedSeconds());
    assertThat(secondResume.extendedDueAt()).isEqualTo(LocalDateTime.of(2027, 2, 2, 10, 0));
    assertThat(secondResume.totalPausedSeconds()).isEqualTo(3L * 86400L);
  }

  @Test
  void shouldEvaluateNearDueOverdueAndForcedShoppingEscalation() {
    LocalDateTime now = LocalDateTime.of(2026, 12, 8, 12, 0);

    SlaEvaluation nearDue =
        slaEngine.evaluate(CaseStatus.PENDING_ACCEPT, "OTA退改", now.plusHours(4), false, null, now);
    assertThat(nearDue.urgency()).isEqualTo(UrgencyLevel.NEAR_DUE);
    assertThat(nearDue.remainingHours()).isEqualTo(4);
    assertThat(nearDue.urgentEscalation()).isFalse();

    SlaEvaluation overdue =
        slaEngine.evaluate(CaseStatus.IN_PROGRESS, "酒店住宿", now.minusHours(3), false, null, now);
    assertThat(overdue.urgency()).isEqualTo(UrgencyLevel.OVERDUE);
    assertThat(overdue.remainingHours()).isEqualTo(-3);
    assertThat(overdue.urgentEscalation()).isTrue();

    SlaEvaluation forcedShopping =
        slaEngine.evaluate(CaseStatus.IN_PROGRESS, "跟团强制购物", now.plusDays(10), false, null, now);
    assertThat(forcedShopping.urgency()).isEqualTo(UrgencyLevel.NORMAL);
    assertThat(forcedShopping.urgentEscalation()).isTrue();

    SlaEvaluation closed =
        slaEngine.evaluate(CaseStatus.CLOSED, "跟团强制购物", now.minusDays(2), false, null, now);
    assertThat(closed.remainingHours()).isZero();
    assertThat(closed.urgentEscalation()).isFalse();
  }
}
