package com.haizhou.admin.domain.model;

import com.haizhou.admin.domain.exception.DomainRuleException;
import java.util.Arrays;

public enum UserRole {
  ACCEPTER("受理员", "ACCEPTER"),
  HANDLER("承办员", "HANDLER"),
  LEADER("督办领导", "LEADER"),
  ADMIN("系统管理员", "ADMIN");

  private final String label;
  private final String authority;

  UserRole(String label, String authority) {
    this.label = label;
    this.authority = authority;
  }

  public String getLabel() {
    return label;
  }

  public String getAuthority() {
    return authority;
  }

  public boolean isReadOnlyLeader() {
    return this == LEADER;
  }

  public static UserRole fromHeaderOrCode(String value) {
    if (value == null || value.isBlank()) {
      return ACCEPTER;
    }
    String normalized = value.trim();
    return Arrays.stream(values())
        .filter(
            item ->
                item.label.equals(normalized)
                    || item.authority.equalsIgnoreCase(normalized)
                    || item.name().equalsIgnoreCase(normalized))
        .findFirst()
        .orElseThrow(() -> new DomainRuleException("A-4031", 403, "非法的管理端角色: " + value));
  }
}
