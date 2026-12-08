package com.haizhou.admin.infrastructure.security;

import com.haizhou.admin.domain.exception.DomainRuleException;
import com.haizhou.admin.domain.model.UserRole;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.List;
import javax.crypto.SecretKey;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
public class RbacRoleFilter extends OncePerRequestFilter {

  public static final String HEADER_ADMIN_ROLE = "X-Admin-Role";
  public static final String HEADER_ADMIN_ACTOR = "X-Admin-Actor";

  private final boolean allowHeaderRoleSwitch;
  private final SecretKey jwtKey;

  public RbacRoleFilter(
      @Value("${haizhou.demo.allow-header-role-switch:false}") boolean allowHeaderRoleSwitch,
      @Value("${haizhou.security.jwt-secret}") String jwtSecret) {
    this.allowHeaderRoleSwitch = allowHeaderRoleSwitch;
    this.jwtKey = Keys.hmacShaKeyFor(sha256(jwtSecret));
  }

  @Override
  protected void doFilterInternal(
      HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
      throws ServletException, IOException {
    try {
      AdminPrincipal principal = resolvePrincipal(request);
      if (principal != null) {
        var auth =
            new UsernamePasswordAuthenticationToken(
                principal,
                null,
                List.of(new SimpleGrantedAuthority("ROLE_" + principal.role().getAuthority())));
        SecurityContextHolder.getContext().setAuthentication(auth);
      }
      filterChain.doFilter(request, response);
    } catch (DomainRuleException ex) {
      response.setStatus(ex.getHttpStatus());
      response.setContentType("application/json;charset=UTF-8");
      response
          .getWriter()
          .write(
              "{\"code\":\""
                  + ex.getCode()
                  + "\",\"message\":\""
                  + ex.getMessage()
                  + "\",\"data\":null}");
    } finally {
      SecurityContextHolder.clearContext();
    }
  }

  private AdminPrincipal resolvePrincipal(HttpServletRequest request) {
    String authorization = request.getHeader("Authorization");
    if (authorization != null && authorization.startsWith("Bearer ")) {
      String token = authorization.substring(7).trim();
      if (!token.isEmpty()) {
        try {
          Claims claims =
              Jwts.parser().verifyWith(jwtKey).build().parseSignedClaims(token).getPayload();
          UserRole role = UserRole.fromHeaderOrCode(claims.get("role", String.class));
          String actor = claims.get("actor", String.class);
          if (actor == null || actor.isBlank()) {
            actor = claims.getSubject();
          }
          if (actor == null || actor.isBlank()) {
            actor = AdminPrincipal.defaultActorFor(role);
          }
          return new AdminPrincipal(actor, role);
        } catch (Exception ex) {
          throw new DomainRuleException("A-4011", 401, "管理端令牌无效或已过期");
        }
      }
    }

    if (allowHeaderRoleSwitch) {
      String roleHeader = request.getHeader(HEADER_ADMIN_ROLE);
      UserRole role = UserRole.fromHeaderOrCode(roleHeader);
      String actorHeader = request.getHeader(HEADER_ADMIN_ACTOR);
      String actor =
          (actorHeader != null && !actorHeader.isBlank())
              ? actorHeader.trim()
              : AdminPrincipal.defaultActorFor(role);
      return new AdminPrincipal(actor, role);
    }

    return null;
  }

  private static byte[] sha256(String raw) {
    try {
      return MessageDigest.getInstance("SHA-256").digest(raw.getBytes(StandardCharsets.UTF_8));
    } catch (NoSuchAlgorithmException ex) {
      throw new IllegalStateException(ex);
    }
  }
}
