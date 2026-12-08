package com.haizhou.admin.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.haizhou.admin.domain.exception.DomainRuleException;
import com.haizhou.admin.domain.model.CaseStatus;
import com.haizhou.admin.domain.model.UserRole;
import com.haizhou.admin.domain.statemachine.CaseStateMachine;
import java.util.Set;
import org.junit.jupiter.api.Test;

class CaseStateMachineTest {

  private final CaseStateMachine machine = new CaseStateMachine();

  @Test
  void shouldVerifyCompleteTransitionMatrix() {
    Set<String> allowedPairs =
        Set.of("待受理->处理中", "待受理->已结案", "处理中->调解中", "处理中->已移送", "处理中->已结案", "调解中->已结案", "调解中->已移送");

    for (CaseStatus from : CaseStatus.values()) {
      for (CaseStatus to : CaseStatus.values()) {
        String pair = from.getLabel() + "->" + to.getLabel();
        boolean expected = allowedPairs.contains(pair);
        assertThat(machine.canTransition(from, to)).as(pair).isEqualTo(expected);
        if (expected) {
          machine.assertCanTransition(from, to, UserRole.ADMIN, "符合规定的充足处理理由");
        } else {
          assertThatThrownBy(
                  () -> machine.assertCanTransition(from, to, UserRole.ADMIN, "符合规定的充足处理理由"))
              .isInstanceOf(DomainRuleException.class)
              .extracting("code")
              .isEqualTo("A-4092");
        }
      }
    }
  }

  @Test
  void shouldRejectLeaderOnAnyStateChange() {
    assertThatThrownBy(
            () ->
                machine.assertCanTransition(
                    CaseStatus.PENDING_ACCEPT, CaseStatus.IN_PROGRESS, UserRole.LEADER, "督办受理"))
        .isInstanceOf(DomainRuleException.class)
        .extracting("code")
        .isEqualTo("A-4031");
  }

  @Test
  void shouldRejectHandlerAcceptingPendingCase() {
    assertThatThrownBy(
            () ->
                machine.assertCanTransition(
                    CaseStatus.PENDING_ACCEPT, CaseStatus.IN_PROGRESS, UserRole.HANDLER, "尝试受理"))
        .isInstanceOf(DomainRuleException.class)
        .extracting("code")
        .isEqualTo("A-4031");
  }

  @Test
  void shouldRequireMinimumReasonLengthForIrreversibleTransitions() {
    assertThatThrownBy(
            () ->
                machine.assertCanTransition(
                    CaseStatus.IN_PROGRESS, CaseStatus.TRANSFERRED, UserRole.HANDLER, "移送"))
        .isInstanceOf(DomainRuleException.class)
        .extracting("code")
        .isEqualTo("A-4002");

    assertThatThrownBy(
            () ->
                machine.assertCanTransition(
                    CaseStatus.IN_MEDIATION, CaseStatus.CLOSED, UserRole.HANDLER, "   "))
        .isInstanceOf(DomainRuleException.class)
        .extracting("code")
        .isEqualTo("A-4002");

    machine.assertCanTransition(
        CaseStatus.IN_MEDIATION, CaseStatus.CLOSED, UserRole.HANDLER, "调解达成且退赔完毕");
  }
}
