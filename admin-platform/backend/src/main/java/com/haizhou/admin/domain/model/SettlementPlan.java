package com.haizhou.admin.domain.model;

public enum SettlementPlan {
  FULL_REFUND("full_refund"),
  PARTIAL_REFUND("partial_refund"),
  REJECT("reject");

  private final String code;

  SettlementPlan(String code) {
    this.code = code;
  }

  public String getCode() {
    return code;
  }
}
