package com.haizhou.enterprise.domain.model;

import com.haizhou.enterprise.domain.exception.DomainRuleException;
import java.util.Arrays;

public enum CaseStatus {
  PENDING("待处理"),
  NEGOTIATING("协商中"),
  SETTLED("已和解"),
  UNSETTLED("未达成");

  private final String label;

  CaseStatus(String label) {
    this.label = label;
  }

  public String getLabel() {
    return label;
  }

  public boolean isTerminal() {
    return this == SETTLED || this == UNSETTLED;
  }

  public static CaseStatus fromLabel(String label) {
    if (label == null || label.isBlank()) {
      throw new DomainRuleException("E-4001", 400, "工单状态不能为空");
    }
    return Arrays.stream(values())
        .filter(item -> item.label.equals(label.trim()))
        .findFirst()
        .orElseThrow(() -> new DomainRuleException("E-4001", 400, "未知工单状态: " + label));
  }
}
