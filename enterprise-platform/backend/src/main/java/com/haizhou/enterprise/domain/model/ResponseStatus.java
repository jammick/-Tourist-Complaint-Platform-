package com.haizhou.enterprise.domain.model;

public enum ResponseStatus {
  PENDING("pending"),
  SUBMITTED("submitted");

  private final String code;

  ResponseStatus(String code) {
    this.code = code;
  }

  public String getCode() {
    return code;
  }
}
