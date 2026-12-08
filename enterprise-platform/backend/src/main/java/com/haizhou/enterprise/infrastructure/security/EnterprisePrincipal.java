package com.haizhou.enterprise.infrastructure.security;

public record EnterprisePrincipal(String token, String scopedCaseNo, boolean demoMode) {}
