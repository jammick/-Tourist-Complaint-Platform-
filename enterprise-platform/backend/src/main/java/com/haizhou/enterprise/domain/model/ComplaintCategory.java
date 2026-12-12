package com.haizhou.enterprise.domain.model;

import java.util.Arrays;

public enum ComplaintCategory {
  HOTEL("酒店住宿"),
  TICKET_OTA("景区门票与OTA"),
  AGENCY_GUIDE("旅行社与导游"),
  DINING_SHOPPING("餐饮购物"),
  TRANSPORT("旅游交通");

  private final String label;

  ComplaintCategory(String label) {
    this.label = label;
  }

  public String getLabel() {
    return label;
  }

  public static boolean isValid(String label) {
    if (label == null || label.isBlank()) {
      return false;
    }
    return Arrays.stream(values()).anyMatch(item -> item.label.equals(label.trim()));
  }
}
