package com.haizhou.enterprise.infrastructure.config;

import com.haizhou.enterprise.domain.policy.EnterpriseSlaEngine;
import com.haizhou.enterprise.domain.policy.NegotiationStateMachine;
import com.haizhou.enterprise.domain.policy.ReceiptNoGenerator;
import com.haizhou.enterprise.domain.policy.ResponseValidationPolicy;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class DomainBeanConfig {

  @Bean
  public ResponseValidationPolicy responseValidationPolicy() {
    return new ResponseValidationPolicy();
  }

  @Bean
  public ReceiptNoGenerator receiptNoGenerator() {
    return new ReceiptNoGenerator();
  }

  @Bean
  public NegotiationStateMachine negotiationStateMachine() {
    return new NegotiationStateMachine();
  }

  @Bean
  public EnterpriseSlaEngine enterpriseSlaEngine() {
    return new EnterpriseSlaEngine();
  }
}
