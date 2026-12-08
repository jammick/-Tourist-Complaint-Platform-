package com.haizhou.enterprise.infrastructure.notification;

import com.haizhou.enterprise.domain.port.NotificationProvider;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

@Component
public class LogNotificationProvider implements NotificationProvider {

  private static final Logger LOG = LoggerFactory.getLogger(LogNotificationProvider.class);

  @Override
  public void notifyCaseResponded(String caseNo, String receiptNo, String responderUnit) {
    LOG.info(
        "[ENTERPRISE-NOTIFY] Case {} responded by {} with receipt {}",
        caseNo,
        responderUnit,
        receiptNo);
  }
}
