package com.haizhou.tourist.domain.model;

import com.haizhou.tourist.domain.exception.DomainRuleException;
import java.util.Arrays;

public enum CaseStatus {
  PENDING_ACCEPT("待受理"),
  IN_PROGRESS("处理中"),
  IN_MEDIATION("调解中"),
  TRANSFERRED("已移送"),
  CLOSED("已结案");

  private final String label;

  CaseStatus(String label) {
    this.label = label;
  }

  public String getLabel() {
    return label;
  }

  public static CaseStatus fromLabel(String label) {
    if (label == null || label.isBlank()) {
      throw new DomainRuleException("T-4001", 400, "案件状态不能为空");
    }
    return Arrays.stream(values())
        .filter(item -> item.label.equals(label.trim()))
        .findFirst()
        .orElseThrow(() -> new DomainRuleException("T-4001", 400, "未知案件状态: " + label));
  }
}
