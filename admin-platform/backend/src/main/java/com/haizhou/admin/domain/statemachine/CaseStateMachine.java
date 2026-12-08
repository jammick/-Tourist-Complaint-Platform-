package com.haizhou.admin.domain.statemachine;

import com.haizhou.admin.domain.exception.DomainRuleException;
import com.haizhou.admin.domain.model.CaseStatus;
import com.haizhou.admin.domain.model.UserRole;
import java.util.EnumMap;
import java.util.EnumSet;
import java.util.Map;
import java.util.Set;

public class CaseStateMachine {

  private static final Map<CaseStatus, Set<CaseStatus>> ALLOWED_TRANSITIONS =
      new EnumMap<>(CaseStatus.class);

  static {
    ALLOWED_TRANSITIONS.put(
        CaseStatus.PENDING_ACCEPT, EnumSet.of(CaseStatus.IN_PROGRESS, CaseStatus.CLOSED));
    ALLOWED_TRANSITIONS.put(
        CaseStatus.IN_PROGRESS,
        EnumSet.of(CaseStatus.IN_MEDIATION, CaseStatus.TRANSFERRED, CaseStatus.CLOSED));
    ALLOWED_TRANSITIONS.put(
        CaseStatus.IN_MEDIATION, EnumSet.of(CaseStatus.CLOSED, CaseStatus.TRANSFERRED));
    ALLOWED_TRANSITIONS.put(CaseStatus.TRANSFERRED, EnumSet.noneOf(CaseStatus.class));
    ALLOWED_TRANSITIONS.put(CaseStatus.CLOSED, EnumSet.noneOf(CaseStatus.class));
  }

  public boolean canTransition(CaseStatus from, CaseStatus to) {
    if (from == null || to == null) {
      return false;
    }
    return ALLOWED_TRANSITIONS.getOrDefault(from, Set.of()).contains(to);
  }

  public void assertCanTransition(CaseStatus from, CaseStatus to, UserRole role, String reason) {
    if (role == null || role.isReadOnlyLeader()) {
      throw new DomainRuleException("A-4031", 403, "督办领导为只读督办角色，无权执行案件状态变更");
    }
    if (!canTransition(from, to)) {
      String fromLabel = from == null ? "null" : from.getLabel();
      String toLabel = to == null ? "null" : to.getLabel();
      throw new DomainRuleException("A-4092", 409, "非法状态迁移：" + fromLabel + " -> " + toLabel);
    }
    if (from == CaseStatus.PENDING_ACCEPT && role != UserRole.ACCEPTER && role != UserRole.ADMIN) {
      throw new DomainRuleException("A-4031", 403, "仅受理员或系统管理员可执行待受理案件的受理/不予受理决定");
    }
    if (to.isTerminal()) {
      String trimmed = reason == null ? "" : reason.trim();
      if (trimmed.length() < 4) {
        throw new DomainRuleException(
            "A-4002", 400, "不可逆操作（" + to.getLabel() + "）必须填写至少 4 个字的处理理由");
      }
    }
  }
}
