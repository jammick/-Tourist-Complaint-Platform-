package com.haizhou.enterprise.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.haizhou.enterprise.domain.exception.DomainRuleException;
import com.haizhou.enterprise.domain.model.CaseStatus;
import com.haizhou.enterprise.domain.policy.NegotiationStateMachine;
import org.junit.jupiter.api.Test;

class NegotiationStateMachineTest {

  private final NegotiationStateMachine stateMachine = new NegotiationStateMachine();

  @Test
  void shouldAllowDirectNegotiationTransitions() {
    assertThat(stateMachine.requireTransition(CaseStatus.PENDING, CaseStatus.NEGOTIATING))
        .isEqualTo(CaseStatus.NEGOTIATING);
    assertThat(stateMachine.requireTransition(CaseStatus.PENDING, CaseStatus.UNSETTLED))
        .isEqualTo(CaseStatus.UNSETTLED);
    assertThat(stateMachine.requireTransition(CaseStatus.NEGOTIATING, CaseStatus.NEGOTIATING))
        .isEqualTo(CaseStatus.NEGOTIATING);
    assertThat(stateMachine.requireTransition(CaseStatus.NEGOTIATING, CaseStatus.SETTLED))
        .isEqualTo(CaseStatus.SETTLED);
    assertThat(stateMachine.requireTransition(CaseStatus.NEGOTIATING, CaseStatus.UNSETTLED))
        .isEqualTo(CaseStatus.UNSETTLED);
  }

  @Test
  void shouldBlockIllegalAndTerminalTransitions() {
    assertThatThrownBy(() -> stateMachine.requireTransition(CaseStatus.PENDING, CaseStatus.SETTLED))
        .isInstanceOf(DomainRuleException.class);
    assertThatThrownBy(
            () -> stateMachine.requireTransition(CaseStatus.SETTLED, CaseStatus.NEGOTIATING))
        .isInstanceOf(DomainRuleException.class);
    assertThatThrownBy(
            () -> stateMachine.requireTransition(CaseStatus.UNSETTLED, CaseStatus.SETTLED))
        .isInstanceOf(DomainRuleException.class);
  }
}
