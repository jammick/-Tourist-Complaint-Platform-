package com.haizhou.admin.interfaces.rest;

import com.haizhou.admin.application.service.AuditQueryService;
import com.haizhou.admin.interfaces.vo.AuditLogVO;
import com.haizhou.admin.interfaces.vo.PageResult;
import com.haizhou.admin.interfaces.vo.Result;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/admin/audit-logs")
public class AuditController {

  private final AuditQueryService auditQueryService;

  public AuditController(AuditQueryService auditQueryService) {
    this.auditQueryService = auditQueryService;
  }

  @GetMapping
  @PreAuthorize("hasAnyRole('LEADER','ADMIN')")
  public Result<PageResult<AuditLogVO>> listAuditLogs(
      @RequestParam(required = false) String caseNo,
      @RequestParam(required = false) String actionType,
      @RequestParam(defaultValue = "1") long page,
      @RequestParam(defaultValue = "20") long size) {
    return Result.ok(auditQueryService.listAuditLogs(caseNo, actionType, page, size));
  }
}
