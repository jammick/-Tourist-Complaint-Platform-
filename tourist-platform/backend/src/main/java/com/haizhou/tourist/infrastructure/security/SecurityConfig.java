package com.haizhou.tourist.infrastructure.security;

import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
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
public class SecurityConfig {

  private final TouristJwtFilter touristJwtFilter;
  private final RateLimitFilter rateLimitFilter;
  private final List<String> allowedOrigins;

  public SecurityConfig(
      TouristJwtFilter touristJwtFilter,
      RateLimitFilter rateLimitFilter,
      @Value("${haizhou.cors.allowed-origins:http://localhost:5173}") List<String> allowedOrigins) {
    this.touristJwtFilter = touristJwtFilter;
    this.rateLimitFilter = rateLimitFilter;
    this.allowedOrigins = allowedOrigins;
  }

  @Bean
  public SecurityFilterChain touristSecurityFilterChain(HttpSecurity http) throws Exception {
    http.csrf(AbstractHttpConfigurer::disable)
        .cors(cors -> cors.configurationSource(corsConfigurationSource()))
        .sessionManagement(
            session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
        .authorizeHttpRequests(
            auth ->
                auth.requestMatchers(
                        "/actuator/health",
                        "/actuator/info",
                        "/v3/api-docs/**",
                        "/swagger-ui/**",
                        "/swagger-ui.html",
                        "/api/v1/tourist/auth/**",
                        "/api/v1/tourist/drafts/**",
                        "/api/v1/tourist/evidences/**",
                        "/api/v1/tourist/demo/**")
                    .permitAll()
                    .requestMatchers(HttpMethod.GET, "/api/v1/tourist/complaints/**")
                    .permitAll()
                    .requestMatchers(HttpMethod.POST, "/api/v1/tourist/complaints")
                    .permitAll()
                    .requestMatchers(
                        "/api/v1/tourist/complaints/*/negotiation/confirm",
                        "/api/v1/tourist/complaints/*/negotiation/reject",
                        "/api/v1/tourist/complaints/*/mediation/sign",
                        "/api/v1/tourist/complaints/*/evaluation")
                    .authenticated()
                    .anyRequest()
                    .denyAll())
        .exceptionHandling(
            ex ->
                ex.authenticationEntryPoint(
                    (req, resp, e) -> {
                      resp.setStatus(401);
                      resp.setContentType("application/json;charset=UTF-8");
                      resp.getWriter()
                          .write(
                              "{\"code\":\"T-4011\",\"message\":\"请先完成手机号验证码校验后再执行此操作\",\"data\":null}");
                    }))
        .addFilterBefore(rateLimitFilter, UsernamePasswordAuthenticationFilter.class)
        .addFilterBefore(touristJwtFilter, UsernamePasswordAuthenticationFilter.class);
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
