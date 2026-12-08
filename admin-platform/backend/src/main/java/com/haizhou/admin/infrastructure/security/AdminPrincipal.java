package com.haizhou.admin.infrastructure.security;

import com.haizhou.admin.domain.model.UserRole;

public record AdminPrincipal(String operatorName, UserRole role) {

  public static String defaultActorFor(UserRole role) {
    return switch (role) {
      case ACCEPTER -> "王芳";
      case HANDLER -> "陈明";
      case LEADER -> "林督办";
      case ADMIN -> "系统管理员";
    };
  }
}
