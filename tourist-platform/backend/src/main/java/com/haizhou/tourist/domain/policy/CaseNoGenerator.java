package com.haizhou.tourist.domain.policy;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.concurrent.ThreadLocalRandom;

public class CaseNoGenerator {

  private static final DateTimeFormatter PREFIX_FMT = DateTimeFormatter.ofPattern("yyyy-MMdd");

  public String nextCaseNo(LocalDateTime now) {
    int suffix = ThreadLocalRandom.current().nextInt(10, 100);
    return "HZ-" + now.format(PREFIX_FMT) + suffix;
  }
}
