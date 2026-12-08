package com.haizhou.tourist.infrastructure.security;

import com.haizhou.tourist.domain.exception.DomainRuleException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
public class TouristJwtFilter extends OncePerRequestFilter {

  private final TouristJwtService jwtService;

  public TouristJwtFilter(TouristJwtService jwtService) {
    this.jwtService = jwtService;
  }

  @Override
  protected void doFilterInternal(
      HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
      throws ServletException, IOException {
    try {
      String auth = request.getHeader("Authorization");
      if (auth != null && auth.startsWith("Bearer ")) {
        String token = auth.substring(7).trim();
        if (!token.isEmpty()) {
          TouristPrincipal principal = jwtService.parseToken(token);
          var authentication =
              new UsernamePasswordAuthenticationToken(
                  principal, null, List.of(new SimpleGrantedAuthority("ROLE_TOURIST")));
          SecurityContextHolder.getContext().setAuthentication(authentication);
        }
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
}
