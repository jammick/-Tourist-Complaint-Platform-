package com.haizhou.tourist.interfaces.rest;

import com.haizhou.tourist.application.service.DemoResetService;
import com.haizhou.tourist.interfaces.vo.Result;
import java.util.Map;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@ConditionalOnProperty(name = "haizhou.demo.enabled", havingValue = "true")
@RequestMapping("/api/v1/tourist/demo")
public class DemoController {

  private final DemoResetService demoResetService;

  public DemoController(DemoResetService demoResetService) {
    this.demoResetService = demoResetService;
  }

  @PostMapping("/reset")
  public Result<Map<String, Object>> resetDemo() {
    demoResetService.resetTouristDemoState();
    return Result.ok(Map.of("reset", true));
  }
}
