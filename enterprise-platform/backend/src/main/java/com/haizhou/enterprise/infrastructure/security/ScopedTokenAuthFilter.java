package com.haizhou.enterprise.infrastructure.security;

import com.haizhou.enterprise.domain.port.TokenResolver;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;
import java.util.Optional;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
public class ScopedTokenAuthFilter extends OncePerRequestFilter {

  private static final String BY_TOKEN_PREFIX = "/api/v1/enterprise/cases/by-token/";
  private static final String HEADER_TOKEN = "X-Enterprise-Token";

  private final TokenResolver tokenResolver;

  public ScopedTokenAuthFilter(TokenResolver tokenResolver) {
    this.tokenResolver = tokenResolver;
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
          writeError(response, 401, "E-4011", "协查令牌无效、签名校验失败或已过期");
          return;
        }
        if (headerToken != null
            && !headerToken.isBlank()
            && !headerToken.trim().equals(pathToken)) {
          writeError(response, 403, "E-4031", "协查令牌与目标工单不匹配");
          return;
        }
        setAuthentication(resolvedPath.get());
      } else if (headerToken != null && !headerToken.isBlank()) {
        Optional<TokenResolver.ResolvedScope> resolvedHeader = tokenResolver.resolve(headerToken);
        if (resolvedHeader.isEmpty()) {
          writeError(response, 401, "E-4011", "协查令牌无效、签名校验失败或已过期");
          return;
        }
        setAuthentication(resolvedHeader.get());
      }
      filterChain.doFilter(request, response);
    } finally {
      SecurityContextHolder.clearContext();
    }
  }

  private void setAuthentication(TokenResolver.ResolvedScope scope) {
    EnterprisePrincipal principal =
        new EnterprisePrincipal(scope.token(), scope.scopedCaseNo(), scope.demoToken());
    var auth =
        new UsernamePasswordAuthenticationToken(
            principal, null, List.of(new SimpleGrantedAuthority("ROLE_ENTERPRISE")));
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
