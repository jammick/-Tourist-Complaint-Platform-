package com.haizhou.enterprise.domain.policy;

import com.haizhou.enterprise.domain.exception.DomainRuleException;
import com.haizhou.enterprise.domain.model.CaseStatus;
import java.util.EnumMap;
import java.util.EnumSet;
import java.util.Map;
import java.util.Set;

public class NegotiationStateMachine {

  private static final Map<CaseStatus, Set<CaseStatus>> ALLOWED_TRANSITIONS =
      new EnumMap<>(CaseStatus.class);

  static {
    ALLOWED_TRANSITIONS.put(
        CaseStatus.PENDING, EnumSet.of(CaseStatus.NEGOTIATING, CaseStatus.UNSETTLED));
    ALLOWED_TRANSITIONS.put(
        CaseStatus.NEGOTIATING,
        EnumSet.of(CaseStatus.NEGOTIATING, CaseStatus.SETTLED, CaseStatus.UNSETTLED));
    ALLOWED_TRANSITIONS.put(CaseStatus.SETTLED, EnumSet.noneOf(CaseStatus.class));
    ALLOWED_TRANSITIONS.put(CaseStatus.UNSETTLED, EnumSet.noneOf(CaseStatus.class));
  }

  public CaseStatus requireTransition(CaseStatus current, CaseStatus target) {
    if (current == null || target == null) {
      throw new DomainRuleException("E-4001", 400, "状态流转参数不能为空");
    }
    if (current.isTerminal()) {
      throw new DomainRuleException("E-4092", 409, "工单已处于终态（" + current.getLabel() + "），不可继续变更");
    }
    Set<CaseStatus> allowed = ALLOWED_TRANSITIONS.getOrDefault(current, Set.of());
    if (!allowed.contains(target)) {
      throw new DomainRuleException(
          "E-4092", 409, "不允许从「" + current.getLabel() + "」变更为「" + target.getLabel() + "」");
    }
    return target;
  }
}
