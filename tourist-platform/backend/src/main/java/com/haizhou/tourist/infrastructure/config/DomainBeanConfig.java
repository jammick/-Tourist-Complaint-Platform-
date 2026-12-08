package com.haizhou.tourist.infrastructure.config;

import com.haizhou.tourist.domain.policy.CaseNoGenerator;
import com.haizhou.tourist.domain.policy.JurisdictionPreviewPolicy;
import com.haizhou.tourist.domain.policy.PhoneMaskPolicy;
import com.haizhou.tourist.domain.policy.WorkingDayCalculator;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class DomainBeanConfig {

  @Bean
  public JurisdictionPreviewPolicy jurisdictionPreviewPolicy() {
    return new JurisdictionPreviewPolicy();
  }

  @Bean
  public PhoneMaskPolicy phoneMaskPolicy() {
    return new PhoneMaskPolicy();
  }

  @Bean
  public CaseNoGenerator caseNoGenerator() {
    return new CaseNoGenerator();
  }

  @Bean
  public WorkingDayCalculator workingDayCalculator() {
    return new WorkingDayCalculator();
  }
}
