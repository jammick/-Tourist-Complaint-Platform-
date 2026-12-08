package com.haizhou.enterprise.domain.model;

import com.haizhou.enterprise.domain.exception.DomainRuleException;
import java.util.Arrays;

public enum SettlementPlan {
  FULL_REFUND("full_refund", "全额退赔"),
  PARTIAL_REFUND("partial_refund", "部分退赔"),
  REJECT("reject", "不同意");

  private final String code;
  private final String label;

  SettlementPlan(String code, String label) {
    this.code = code;
    this.label = label;
  }

  public String getCode() {
    return code;
  }

  public String getLabel() {
    return label;
  }

  public static SettlementPlan fromCode(String code) {
    if (code == null || code.isBlank()) {
      throw new DomainRuleException("E-4001", 400, "和解方案不能为空");
    }
    return Arrays.stream(values())
        .filter(item -> item.code.equalsIgnoreCase(code.trim()))
        .findFirst()
        .orElseThrow(() -> new DomainRuleException("E-4001", 400, "非法的和解方案: " + code));
  }
}
