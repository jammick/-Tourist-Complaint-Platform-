package com.haizhou.enterprise.infrastructure.security;

import com.haizhou.enterprise.domain.port.TokenResolver;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.List;
import java.util.Optional;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
public class ScopedTokenAuthFilter extends OncePerRequestFilter {

  private static final String BY_TOKEN_PREFIX = "/api/v1/enterprise/cases/by-token/";
  private static final String CASES_EXACT = "/api/v1/enterprise/cases";
  private static final String DASHBOARD_PREFIX = "/api/v1/enterprise/dashboard";
  private static final String HEADER_TOKEN = "X-Enterprise-Token";
  private static final String HEADER_WORKBENCH_KEY = "X-Enterprise-Workbench-Key";

  private final TokenResolver tokenResolver;
  private final boolean demoEnabled;
  private final String workbenchApiKey;

  public ScopedTokenAuthFilter(
      TokenResolver tokenResolver,
      @Value("${haizhou.demo.enabled:false}") boolean demoEnabled,
      @Value("${haizhou.security.workbench-api-key:}") String workbenchApiKey) {
    this.tokenResolver = tokenResolver;
    this.demoEnabled = demoEnabled;
    this.workbenchApiKey = workbenchApiKey == null ? "" : workbenchApiKey.trim();
  }

  @Override
  protected void doFilterInternal(
      HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
      throws ServletException, IOException {
    String uri = request.getRequestURI();
    String pathToken = extractPathToken(uri);
    String headerToken = request.getHeader(HEADER_TOKEN);

    try {
      if (pathToken != null) {
        Optional<TokenResolver.ResolvedScope> resolvedPath = tokenResolver.resolve(pathToken);
        if (resolvedPath.isEmpty()) {
          writeError(response, 401, "E-4011", "企业工单专链令牌无效、签名校验失败或已过期");
          return;
        }
        if (headerToken != null
            && !headerToken.isBlank()
            && !headerToken.trim().equals(pathToken)) {
          writeError(response, 403, "E-4031", "企业令牌与目标工单不匹配");
          return;
        }
        setScopedAuthentication(resolvedPath.get());
      } else if (isWorkbenchRoute(uri)) {
        String providedKey = request.getHeader(HEADER_WORKBENCH_KEY);
        boolean keyMatches =
            providedKey != null
                && !workbenchApiKey.isEmpty()
                && MessageDigest.isEqual(
                    providedKey.trim().getBytes(StandardCharsets.UTF_8),
                    workbenchApiKey.getBytes(StandardCharsets.UTF_8));
        if (demoEnabled || keyMatches) {
          setWorkbenchAuthentication();
        } else if (headerToken != null && !headerToken.isBlank()) {
          Optional<TokenResolver.ResolvedScope> resolvedHeader = tokenResolver.resolve(headerToken);
          if (resolvedHeader.isEmpty()) {
            writeError(response, 401, "E-4011", "工作台凭证或令牌无效");
            return;
          }
          setScopedAuthentication(resolvedHeader.get());
        }
      } else if (headerToken != null && !headerToken.isBlank()) {
        Optional<TokenResolver.ResolvedScope> resolvedHeader = tokenResolver.resolve(headerToken);
        if (resolvedHeader.isEmpty()) {
          writeError(response, 401, "E-4011", "企业令牌无效、签名校验失败或已过期");
          return;
        }
        setScopedAuthentication(resolvedHeader.get());
      }
      filterChain.doFilter(request, response);
    } finally {
      SecurityContextHolder.clearContext();
    }
  }

  private boolean isWorkbenchRoute(String uri) {
    if (uri == null) {
      return false;
    }
    return CASES_EXACT.equals(uri) || uri.startsWith(DASHBOARD_PREFIX);
  }

  private void setScopedAuthentication(TokenResolver.ResolvedScope scope) {
    EnterprisePrincipal principal =
        new EnterprisePrincipal(scope.token(), scope.scopedCaseNo(), scope.demoToken());
    var auth =
        new UsernamePasswordAuthenticationToken(
            principal, null, List.of(new SimpleGrantedAuthority("ROLE_ENTERPRISE")));
    SecurityContextHolder.getContext().setAuthentication(auth);
  }

  private void setWorkbenchAuthentication() {
    EnterprisePrincipal principal = new EnterprisePrincipal("workbench", null, demoEnabled);
    var auth =
        new UsernamePasswordAuthenticationToken(
            principal,
            null,
            List.of(
                new SimpleGrantedAuthority("ROLE_ENTERPRISE_STAFF"),
                new SimpleGrantedAuthority("ROLE_ENTERPRISE")));
    SecurityContextHolder.getContext().setAuthentication(auth);
  }

  private String extractPathToken(String uri) {
    if (uri == null || !uri.startsWith(BY_TOKEN_PREFIX)) {
      return null;
    }
    String rest = uri.substring(BY_TOKEN_PREFIX.length());
    int slashIdx = rest.indexOf('/');
    String token = slashIdx >= 0 ? rest.substring(0, slashIdx) : rest;
    return token.isBlank() ? null : token;
  }

  private void writeError(HttpServletResponse response, int status, String code, String message)
      throws IOException {
    response.setStatus(status);
    response.setContentType("application/json;charset=UTF-8");
    response
        .getWriter()
        .write("{\"code\":\"" + code + "\",\"message\":\"" + message + "\",\"data\":null}");
  }
}
