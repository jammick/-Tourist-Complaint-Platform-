package com.haizhou.enterprise.infrastructure.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

  @Bean
  public OpenAPI enterpriseOpenApi() {
    return new OpenAPI()
        .info(
            new Info()
                .title("海州市旅游投诉受理与处理平台 · 企业应答端 API")
                .version("v1")
                .description("企业免登录协查专链、佐证上传与正式答辩回执接口（演示环境数据为模拟）"));
  }
}
