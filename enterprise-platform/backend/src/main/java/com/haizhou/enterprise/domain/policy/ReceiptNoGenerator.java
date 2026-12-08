package com.haizhou.enterprise.domain.policy;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.concurrent.ThreadLocalRandom;

public class ReceiptNoGenerator {

  private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("yyyyMMdd");

  public String nextReceiptNo(LocalDate today, String caseNo) {
    String suffix =
        (caseNo != null && caseNo.length() >= 4)
            ? caseNo.substring(caseNo.length() - 4)
            : String.format("%04d", ThreadLocalRandom.current().nextInt(1000, 10000));
    return "HZ-RESP-" + today.format(DATE_FMT) + "-" + suffix;
  }
}
