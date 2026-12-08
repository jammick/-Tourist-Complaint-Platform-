package com.haizhou.enterprise.domain.port;

public interface NotificationProvider {

  void notifyCaseResponded(String caseNo, String receiptNo, String responderUnit);
}
