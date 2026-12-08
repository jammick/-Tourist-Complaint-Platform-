package com.haizhou.admin.interfaces.rest;

import com.haizhou.admin.application.service.DashboardQueryService;
import com.haizhou.admin.application.service.ExportAppService;
import com.haizhou.admin.interfaces.advice.BizException;
import com.haizhou.admin.interfaces.vo.DashboardOverviewVO;
import com.haizhou.admin.interfaces.vo.Result;
import java.nio.charset.StandardCharsets;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/admin/dashboard")
public class DashboardController {

  private final DashboardQueryService dashboardQueryService;
  private final ExportAppService exportAppService;

  public DashboardController(
      DashboardQueryService dashboardQueryService, ExportAppService exportAppService) {
    this.dashboardQueryService = dashboardQueryService;
    this.exportAppService = exportAppService;
  }

  @GetMapping("/overview")
  @PreAuthorize("hasAnyRole('ACCEPTER','HANDLER','LEADER','ADMIN')")
  public Result<DashboardOverviewVO> getOverview(@RequestParam(required = false) String district) {
    return Result.ok(dashboardQueryService.getOverview(district));
  }

  @GetMapping("/export")
  @PreAuthorize("hasAnyRole('ACCEPTER','HANDLER','LEADER','ADMIN')")
  public ResponseEntity<byte[]> exportDashboard(
      @RequestParam(defaultValue = "csv") String format,
      @RequestParam(required = false) String district) {
    String scopeSlug = (district == null || district.isBlank()) ? "all" : district.trim();
    if ("csv".equalsIgnoreCase(format)) {
      byte[] bytes = exportAppService.exportCsv(district);
      HttpHeaders headers = new HttpHeaders();
      headers.setContentType(new MediaType("text", "csv", StandardCharsets.UTF_8));
      headers.setContentDisposition(
          ContentDisposition.attachment()
              .filename("haizhou-cases-" + scopeSlug + ".csv", StandardCharsets.UTF_8)
              .build());
      return ResponseEntity.ok().headers(headers).body(bytes);
    }
    if ("json".equalsIgnoreCase(format)) {
      byte[] bytes = exportAppService.exportJson(district);
      HttpHeaders headers = new HttpHeaders();
      headers.setContentType(MediaType.APPLICATION_JSON);
      headers.setContentDisposition(
          ContentDisposition.attachment()
              .filename("haizhou-kpi-" + scopeSlug + ".json", StandardCharsets.UTF_8)
              .build());
      return ResponseEntity.ok().headers(headers).body(bytes);
    }
    throw new BizException("A-4001", 400, "不支持的导出格式：" + format);
  }
}
