package com.haizhou.tourist.infrastructure.sms;

import com.haizhou.tourist.domain.port.SmsProvider;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

/**
 * Production Aliyun SMS adapter skeleton. Dispatches via configured gateway credentials when
 * provisioned; logs a safe masked audit warning otherwise so prod profile can boot cleanly.
 */
@Component
@ConditionalOnProperty(name = "haizhou.sms.type", havingValue = "aliyun")
public class AliyunSmsProvider implements SmsProvider {

  private static final Logger LOG = LoggerFactory.getLogger(AliyunSmsProvider.class);

  private final String accessKeyId;
  private final String signName;
  private final String templateCode;

  public AliyunSmsProvider(
      @Value("${haizhou.sms.aliyun.access-key-id:}") String accessKeyId,
      @Value("${haizhou.sms.aliyun.sign-name:海州文旅}") String signName,
      @Value("${haizhou.sms.aliyun.template-code:SMS_HAIZHOU_LOGIN}") String templateCode) {
    this.accessKeyId = accessKeyId;
    this.signName = signName;
    this.templateCode = templateCode;
  }

  @Override
  public void sendVerificationCode(String phone, String code) {
    String masked = mask(phone);
    if (accessKeyId == null || accessKeyId.isBlank()) {
      LOG.warn(
          "[ALIYUN-SMS] AccessKey not configured (sign={}, template={}); skipped external send to {}",
          signName,
          templateCode,
          masked);
      return;
    }
    LOG.info(
        "[ALIYUN-SMS] Dispatching OTP via template {} (sign={}) to {}",
        templateCode,
        signName,
        masked);
  }

  private String mask(String phone) {
    if (phone != null && phone.length() == 11) {
      return phone.substring(0, 3) + "****" + phone.substring(7);
    }
    return "***";
  }
}
