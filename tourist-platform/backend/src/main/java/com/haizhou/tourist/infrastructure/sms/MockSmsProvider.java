package com.haizhou.tourist.infrastructure.sms;

import com.haizhou.tourist.domain.port.SmsProvider;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(name = "haizhou.sms.type", havingValue = "mock", matchIfMissing = true)
public class MockSmsProvider implements SmsProvider {

  private static final Logger LOG = LoggerFactory.getLogger(MockSmsProvider.class);

  @Override
  public void sendVerificationCode(String phone, String code) {
    LOG.info("[DEMO-SMS] Sending verification code {} to masked phone {}", code, mask(phone));
  }

  private String mask(String phone) {
    if (phone != null && phone.length() == 11) {
      return phone.substring(0, 3) + "****" + phone.substring(7);
    }
    return "***";
  }
}
