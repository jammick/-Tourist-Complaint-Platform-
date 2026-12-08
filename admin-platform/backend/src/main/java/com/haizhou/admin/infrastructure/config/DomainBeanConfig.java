package com.haizhou.admin.infrastructure.config;

import com.haizhou.admin.domain.jurisdiction.JurisdictionRuleEngine;
import com.haizhou.admin.domain.sla.CaseSlaEngine;
import com.haizhou.admin.domain.sla.WorkingDayCalculator;
import com.haizhou.admin.domain.statemachine.CaseStateMachine;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class DomainBeanConfig {

  @Bean
  public CaseStateMachine caseStateMachine() {
    return new CaseStateMachine();
  }

  @Bean
  public WorkingDayCalculator workingDayCalculator() {
    return new WorkingDayCalculator();
  }

  @Bean
  public CaseSlaEngine caseSlaEngine(WorkingDayCalculator workingDayCalculator) {
    return new CaseSlaEngine(workingDayCalculator);
  }

  @Bean
  public JurisdictionRuleEngine jurisdictionRuleEngine() {
    return new JurisdictionRuleEngine();
  }
}
