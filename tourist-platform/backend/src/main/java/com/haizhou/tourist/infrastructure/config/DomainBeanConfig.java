package com.haizhou.tourist.infrastructure.config;

import com.haizhou.tourist.domain.policy.CaseNoGenerator;
import com.haizhou.tourist.domain.policy.PhoneMaskPolicy;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class DomainBeanConfig {

  @Bean
  public PhoneMaskPolicy phoneMaskPolicy() {
    return new PhoneMaskPolicy();
  }

  @Bean
  public CaseNoGenerator caseNoGenerator() {
    return new CaseNoGenerator();
  }
}
