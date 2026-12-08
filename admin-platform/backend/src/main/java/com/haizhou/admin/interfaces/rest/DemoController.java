package com.haizhou.admin.interfaces.rest;

import com.haizhou.admin.application.service.DemoResetService;
import com.haizhou.admin.interfaces.vo.Result;
import java.util.Map;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@ConditionalOnProperty(name = "haizhou.demo.enabled", havingValue = "true")
@RequestMapping("/api/v1/admin/demo")
public class DemoController {

  private final DemoResetService demoResetService;

  public DemoController(DemoResetService demoResetService) {
    this.demoResetService = demoResetService;
  }

  @PostMapping("/reset")
  @PreAuthorize("hasAnyRole('ACCEPTER','HANDLER','LEADER','ADMIN')")
  public Result<Map<String, Object>> resetDemoData() {
    demoResetService.resetDemoData();
    return Result.ok(Map.of("reset", true, "caseCount", 12));
  }
}
