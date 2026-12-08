package com.haizhou.enterprise.interfaces.advice;

public class BizException extends RuntimeException {

  private final String code;
  private final int httpStatus;

  public BizException(String code, int httpStatus, String message) {
    super(message);
    this.code = code;
    this.httpStatus = httpStatus;
  }

  public String getCode() {
    return code;
  }

  public int getHttpStatus() {
    return httpStatus;
  }
}
