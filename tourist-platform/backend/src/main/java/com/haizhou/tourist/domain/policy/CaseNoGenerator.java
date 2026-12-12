package com.haizhou.tourist.domain.policy;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.concurrent.ThreadLocalRandom;

public class CaseNoGenerator {

  private static final DateTimeFormatter MONTH_FMT = DateTimeFormatter.ofPattern("yyyyMM");

  public String nextCaseNo(LocalDateTime now) {
    int seq = ThreadLocalRandom.current().nextInt(1000, 10000);
    return "HZ-" + now.format(MONTH_FMT) + "-" + seq;
  }
}
