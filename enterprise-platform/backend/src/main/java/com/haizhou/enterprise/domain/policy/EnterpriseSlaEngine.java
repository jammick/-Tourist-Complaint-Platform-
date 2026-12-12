package com.haizhou.enterprise.domain.policy;

import com.haizhou.enterprise.domain.model.CaseStatus;
import java.time.Duration;
import java.time.LocalDateTime;

public class EnterpriseSlaEngine {

  public SlaEvaluation evaluate(CaseStatus status, LocalDateTime dueAt, LocalDateTime now) {
    if (status == CaseStatus.SETTLED) {
      return new SlaEvaluation("completed", "已达成和解", 0);
    }
    if (status == CaseStatus.UNSETTLED) {
      return new SlaEvaluation("completed", "协商未达成", 0);
    }
    long hours = dueAt == null ? 24 : Duration.between(now, dueAt).toHours();
    if (status == CaseStatus.PENDING) {
      if (hours < 0) {
        long overdueHours = Math.max(1, Math.abs(hours));
        return new SlaEvaluation("overdue", "已超期 " + overdueHours + " 时", (int) hours);
      }
      if (hours <= 4) {
        return new SlaEvaluation("near_due", "临期 · 剩 " + Math.max(1, hours) + " 时", (int) hours);
      }
      return new SlaEvaluation("normal", "剩余 " + hours + " 时", (int) hours);
    }
    // NEGOTIATING (7 natural days)
    if (hours < 0) {
      long overdueDays = Math.max(1, (Math.abs(hours) + 23) / 24);
      return new SlaEvaluation("overdue", "协商超期 " + overdueDays + " 天", (int) hours);
    }
    if (hours <= 24) {
      return new SlaEvaluation("near_due", "协商临期 · 剩 " + Math.max(1, hours) + " 时", (int) hours);
    }
    long days = Math.max(1, (hours + 12) / 24);
    return new SlaEvaluation("normal", "协商剩余 " + days + " 天", (int) hours);
  }

  public record SlaEvaluation(String urgency, String timeText, int remainingHours) {}
}
