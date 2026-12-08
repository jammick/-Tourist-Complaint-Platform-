package com.haizhou.admin.infrastructure.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

  @Bean
  public OpenAPI adminOpenApi() {
    return new OpenAPI()
        .info(
            new Info()
                .title("海州市旅游投诉受理与处理平台 · 管理端 API")
                .version("v1")
                .description("管理端案件办理、双时限引擎、合规审计与领导驾驶舱接口（演示环境数据为模拟）"));
  }
}
