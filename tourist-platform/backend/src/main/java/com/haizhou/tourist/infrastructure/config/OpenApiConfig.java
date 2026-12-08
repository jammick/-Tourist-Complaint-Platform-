package com.haizhou.tourist.infrastructure.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

  @Bean
  public OpenAPI touristOpenApi() {
    return new OpenAPI()
        .info(
            new Info()
                .title("海州市旅游投诉受理与处理平台 · 游客端 API")
                .version("v1")
                .description("游客端 H5 投诉提交、草稿同步、进度查询、调解签字与评价复核接口（演示环境数据为模拟）"));
  }
}
