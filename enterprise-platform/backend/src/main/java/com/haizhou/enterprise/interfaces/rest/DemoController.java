package com.haizhou.enterprise.interfaces.rest;

import com.haizhou.enterprise.application.service.DemoResetService;
import com.haizhou.enterprise.interfaces.vo.Result;
import java.util.Map;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@ConditionalOnProperty(name = "haizhou.demo.enabled", havingValue = "true")
@RequestMapping("/api/v1/enterprise/demo")
public class DemoController {

  private final DemoResetService demoResetService;

  public DemoController(DemoResetService demoResetService) {
    this.demoResetService = demoResetService;
  }

  @PostMapping("/reset")
  public Result<Map<String, Object>> resetDemo() {
    demoResetService.resetPendingDemoResponses();
    return Result.ok(Map.of("reset", true));
  }
}
