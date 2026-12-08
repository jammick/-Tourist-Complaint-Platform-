package com.haizhou.admin.domain.model;

public enum UrgencyLevel {
  NORMAL("normal"),
  NEAR_DUE("near_due"),
  OVERDUE("overdue"),
  COMPLETED("completed");

  private final String code;

  UrgencyLevel(String code) {
    this.code = code;
  }

  public String getCode() {
    return code;
  }

  public static UrgencyLevel fromCode(String code) {
    if (code == null || code.isBlank()) {
      return NORMAL;
    }
    for (UrgencyLevel level : values()) {
      if (level.code.equalsIgnoreCase(code.trim())) {
        return level;
      }
    }
    return NORMAL;
  }
}
