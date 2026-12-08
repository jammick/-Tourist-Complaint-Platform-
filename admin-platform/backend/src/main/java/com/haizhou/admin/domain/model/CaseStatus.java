package com.haizhou.admin.domain.model;

import com.haizhou.admin.domain.exception.DomainRuleException;
import java.util.Arrays;

public enum CaseStatus {
  PENDING_ACCEPT("待受理", false),
  IN_PROGRESS("处理中", false),
  IN_MEDIATION("调解中", false),
  TRANSFERRED("已移送", true),
  CLOSED("已结案", true);

  private final String label;
  private final boolean terminal;

  CaseStatus(String label, boolean terminal) {
    this.label = label;
    this.terminal = terminal;
  }

  public String getLabel() {
    return label;
  }

  public boolean isTerminal() {
    return terminal;
  }

  public static CaseStatus fromLabel(String label) {
    if (label == null || label.isBlank()) {
      throw new DomainRuleException("A-4001", 400, "案件状态不能为空");
    }
    return Arrays.stream(values())
        .filter(item -> item.label.equals(label.trim()))
        .findFirst()
        .orElseThrow(() -> new DomainRuleException("A-4001", 400, "未知的案件状态: " + label));
  }
}
