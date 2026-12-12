package com.haizhou.enterprise.interfaces.rest;

import com.haizhou.enterprise.application.service.DashboardQueryService;
import com.haizhou.enterprise.application.service.ExportAppService;
import com.haizhou.enterprise.interfaces.advice.BizException;
import com.haizhou.enterprise.interfaces.vo.DashboardOverviewVO;
import com.haizhou.enterprise.interfaces.vo.Result;
import java.nio.charset.StandardCharsets;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/enterprise/dashboard")
public class DashboardController {

  private final DashboardQueryService dashboardQueryService;
  private final ExportAppService exportAppService;

  public DashboardController(
      DashboardQueryService dashboardQueryService, ExportAppService exportAppService) {
    this.dashboardQueryService = dashboardQueryService;
    this.exportAppService = exportAppService;
  }

  @GetMapping("/overview")
  public Result<DashboardOverviewVO> getOverview(
      @RequestParam(required = false) String enterpriseName) {
    return Result.ok(dashboardQueryService.getOverview(enterpriseName));
  }

  @GetMapping("/export")
  public ResponseEntity<byte[]> exportDashboard(
      @RequestParam(defaultValue = "csv") String format,
      @RequestParam(required = false) String enterpriseName) {
    String scopeSlug =
        (enterpriseName == null || enterpriseName.isBlank()) ? "all" : enterpriseName.trim();
    if ("csv".equalsIgnoreCase(format)) {
      byte[] bytes = exportAppService.exportCsv(enterpriseName);
      HttpHeaders headers = new HttpHeaders();
      headers.setContentType(new MediaType("text", "csv", StandardCharsets.UTF_8));
      headers.setContentDisposition(
          ContentDisposition.attachment()
              .filename("haizhou-enterprise-cases-" + scopeSlug + ".csv", StandardCharsets.UTF_8)
              .build());
      return ResponseEntity.ok().headers(headers).body(bytes);
    }
    if ("json".equalsIgnoreCase(format)) {
      byte[] bytes = exportAppService.exportJson(enterpriseName);
      HttpHeaders headers = new HttpHeaders();
      headers.setContentType(MediaType.APPLICATION_JSON);
      headers.setContentDisposition(
          ContentDisposition.attachment()
              .filename("haizhou-enterprise-kpi-" + scopeSlug + ".json", StandardCharsets.UTF_8)
              .build());
      return ResponseEntity.ok().headers(headers).body(bytes);
    }
    throw new BizException("E-4001", 400, "不支持的导出格式：" + format);
  }
}
