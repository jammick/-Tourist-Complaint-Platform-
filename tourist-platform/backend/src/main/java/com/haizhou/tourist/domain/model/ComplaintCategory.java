package com.haizhou.tourist.domain.model;

import java.util.Set;

public final class ComplaintCategory {

  public static final Set<String> VALID_CATEGORIES =
      Set.of(
          "酒店住宿", "景区门票与OTA", "旅行社与导游", "旅游交通", "餐饮购物", "OTA退改", "跟团强制购物", "景区票务", "餐饮消费", "导游服务");

  private ComplaintCategory() {}

  public static boolean isValid(String category) {
    return category != null && VALID_CATEGORIES.contains(category.trim());
  }
}
