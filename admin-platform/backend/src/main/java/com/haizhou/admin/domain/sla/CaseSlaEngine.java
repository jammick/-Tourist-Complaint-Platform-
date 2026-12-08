package com.haizhou.admin.domain.sla;

import com.haizhou.admin.domain.model.CaseStatus;
import com.haizhou.admin.domain.model.UrgencyLevel;
import java.time.Duration;
import java.time.LocalDateTime;

public class CaseSlaEngine {

  public static final int ACCEPTANCE_WORKING_DAYS = 2;
  public static final int DISPOSITION_NATURAL_DAYS = 60;
  public static final long NEAR_DUE_THRESHOLD_HOURS = 8;
  private static final String FORCED_SHOPPING_CATEGORY = "跟团强制购物";

  private final WorkingDayCalculator workingDayCalculator;

  public CaseSlaEngine(WorkingDayCalculator workingDayCalculator) {
    this.workingDayCalculator = workingDayCalculator;
  }

  public LocalDateTime calculateAcceptanceDeadline(
      LocalDateTime submittedAt, HolidayCalendar calendar) {
    return workingDayCalculator.addWorkingDays(submittedAt, ACCEPTANCE_WORKING_DAYS, calendar);
  }

  public LocalDateTime calculateDispositionDeadline(LocalDateTime acceptedAt) {
    return acceptedAt.plusDays(DISPOSITION_NATURAL_DAYS);
  }

  public ResumeClockResult resumeClock(
      LocalDateTime currentDueAt,
      LocalDateTime pausedAt,
      LocalDateTime resumedAt,
      long existingPausedSeconds) {
    if (pausedAt == null || resumedAt == null || !resumedAt.isAfter(pausedAt)) {
      return new ResumeClockResult(currentDueAt, existingPausedSeconds, 0L);
    }
    long pausedDelta = Duration.between(pausedAt, resumedAt).getSeconds();
    LocalDateTime extendedDueAt = currentDueAt.plusSeconds(pausedDelta);
    return new ResumeClockResult(extendedDueAt, existingPausedSeconds + pausedDelta, pausedDelta);
  }

  public SlaEvaluation evaluate(
      CaseStatus status,
      String category,
      LocalDateTime dueAt,
      boolean clockPaused,
      LocalDateTime pausedAt,
      LocalDateTime now) {
    if (status == CaseStatus.CLOSED) {
      return new SlaEvaluation(UrgencyLevel.NORMAL, 0, "按期办结", false);
    }
    if (status == CaseStatus.TRANSFERRED) {
      return new SlaEvaluation(UrgencyLevel.NORMAL, 0, "已移送执法", false);
    }

    LocalDateTime effectiveNow = (clockPaused && pausedAt != null) ? pausedAt : now;
    if (effectiveNow.isAfter(dueAt)) {
      long overdueHours = Math.max(1L, Duration.between(dueAt, effectiveNow).toHours());
      int negHours = (int) Math.max(-Integer.MAX_VALUE, -overdueHours);
      return new SlaEvaluation(
          UrgencyLevel.OVERDUE, negHours, formatOverdueText(overdueHours), true);
    }

    long remaining = Duration.between(effectiveNow, dueAt).toHours();
    boolean forcedShopping = FORCED_SHOPPING_CATEGORY.equals(category);
    if (remaining <= NEAR_DUE_THRESHOLD_HOURS) {
      String text = clockPaused ? "计时已中止" : "临期 · 剩 " + Math.max(1L, remaining) + " 时";
      return new SlaEvaluation(
          UrgencyLevel.NEAR_DUE, (int) Math.max(1L, remaining), text, forcedShopping);
    }

    String text;
    if (clockPaused) {
      text = "计时已中止";
    } else if (remaining < 48) {
      text = "剩余 " + remaining + " 时";
    } else {
      text = "剩余 " + (remaining / 24) + " 天";
    }
    return new SlaEvaluation(UrgencyLevel.NORMAL, (int) remaining, text, forcedShopping);
  }

  private String formatOverdueText(long overdueHours) {
    if (overdueHours >= 48) {
      return "已超期 " + (overdueHours / 24) + " 天";
    }
    return "已超期 " + overdueHours + " 时";
  }

  public record ResumeClockResult(
      LocalDateTime extendedDueAt, long totalPausedSeconds, long addedPausedSeconds) {}
}
