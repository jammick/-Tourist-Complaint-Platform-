package com.haizhou.enterprise.domain.model;

public enum DeadlineTone {
  NORMAL("normal"),
  WARNING("warning"),
  OVERDUE("overdue"),
  COMPLETED("completed");

  private final String code;

  DeadlineTone(String code) {
    this.code = code;
  }

  public String getCode() {
    return code;
  }

  public static DeadlineTone fromUrgency(String urgency, String status) {
    if (CaseStatus.SETTLED.getLabel().equals(status)
        || CaseStatus.UNSETTLED.getLabel().equals(status)) {
      return COMPLETED;
    }
    if ("overdue".equalsIgnoreCase(urgency)) {
      return OVERDUE;
    }
    if ("near_due".equalsIgnoreCase(urgency)) {
      return WARNING;
    }
    return NORMAL;
  }
}
