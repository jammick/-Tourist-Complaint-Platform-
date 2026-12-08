package com.haizhou.tourist.domain.policy;

public class PhoneMaskPolicy {

  public String mask(String phone) {
    if (phone == null || phone.isBlank()) {
      return "未填写";
    }
    String digits = phone.replaceAll("\\D", "");
    if (digits.length() == 11) {
      return digits.substring(0, 3) + "****" + digits.substring(7);
    }
    if (digits.length() >= 7) {
      return digits.substring(0, 3) + "****" + digits.substring(digits.length() - 2);
    }
    return phone;
  }
}
