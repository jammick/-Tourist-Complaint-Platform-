package com.haizhou.enterprise.infrastructure.security;

import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
@EnableWebSecurity
public class EnterpriseSecurityConfig {

  private final ScopedTokenAuthFilter scopedTokenAuthFilter;
  private final List<String> allowedOrigins;
  private final boolean demoEnabled;

  public EnterpriseSecurityConfig(
      ScopedTokenAuthFilter scopedTokenAuthFilter,
      @Value("${haizhou.cors.allowed-origins:http://localhost:5175}") List<String> allowedOrigins,
      @Value("${haizhou.demo.enabled:false}") boolean demoEnabled) {
    this.scopedTokenAuthFilter = scopedTokenAuthFilter;
    this.allowedOrigins = allowedOrigins;
    this.demoEnabled = demoEnabled;
  }

  @Bean
  public SecurityFilterChain enterpriseSecurityFilterChain(HttpSecurity http) throws Exception {
    http.csrf(AbstractHttpConfigurer::disable)
        .cors(cors -> cors.configurationSource(corsConfigurationSource()))
        .sessionManagement(
            session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
        .authorizeHttpRequests(
            auth -> {
              auth.requestMatchers(
                      "/actuator/health",
                      "/actuator/info",
                      "/v3/api-docs/**",
                      "/swagger-ui/**",
                      "/swagger-ui.html",
                      "/api/v1/enterprise/demo/**")
                  .permitAll();
              if (demoEnabled) {
                auth.requestMatchers("/api/v1/enterprise/cases").permitAll();
              } else {
                auth.requestMatchers("/api/v1/enterprise/cases").authenticated();
              }
              auth.requestMatchers("/api/v1/enterprise/cases/by-token/**")
                  .authenticated()
                  .anyRequest()
                  .denyAll();
            })
        .exceptionHandling(
            ex ->
                ex.authenticationEntryPoint(
                    (req, resp, e) -> {
                      resp.setStatus(401);
                      resp.setContentType("application/json;charset=UTF-8");
                      resp.getWriter()
                          .write("{\"code\":\"E-4011\",\"message\":\"协查令牌无效或缺失\",\"data\":null}");
                    }))
        .addFilterBefore(scopedTokenAuthFilter, UsernamePasswordAuthenticationFilter.class);
    return http.build();
  }

  @Bean
  public CorsConfigurationSource corsConfigurationSource() {
    CorsConfiguration config = new CorsConfiguration();
    config.setAllowedOrigins(allowedOrigins);
    config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
    config.setAllowedHeaders(List.of("*"));
    config.setExposedHeaders(List.of("X-Trace-Id"));
    config.setAllowCredentials(true);

    UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
    source.registerCorsConfiguration("/**", config);
    return source;
  }
}
