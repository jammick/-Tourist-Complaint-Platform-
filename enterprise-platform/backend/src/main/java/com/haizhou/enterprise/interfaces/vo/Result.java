package com.haizhou.enterprise.interfaces.vo;

import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import org.slf4j.MDC;

public record Result<T>(String code, String message, T data, String traceId, String timestamp) {

  private static final ZoneId SHANGHAI = ZoneId.of("Asia/Shanghai");
  private static final DateTimeFormatter ISO_FMT = DateTimeFormatter.ISO_OFFSET_DATE_TIME;

  public static <T> Result<T> ok(T data) {
    return new Result<>("OK", "success", data, currentTraceId(), nowIso());
  }

  public static <T> Result<T> error(String code, String message, T data) {
    return new Result<>(code, message, data, currentTraceId(), nowIso());
  }

  private static String currentTraceId() {
    String tid = MDC.get("traceId");
    return tid == null ? "" : tid;
  }

  private static String nowIso() {
    return OffsetDateTime.now(SHANGHAI).format(ISO_FMT);
  }
}
