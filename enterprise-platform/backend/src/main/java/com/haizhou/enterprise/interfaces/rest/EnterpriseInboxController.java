package com.haizhou.enterprise.interfaces.rest;

import com.haizhou.enterprise.application.service.EnterpriseInboxService;
import com.haizhou.enterprise.infrastructure.security.EnterprisePrincipal;
import com.haizhou.enterprise.interfaces.vo.EnterpriseCaseVO;
import com.haizhou.enterprise.interfaces.vo.EnterpriseInboxVO;
import com.haizhou.enterprise.interfaces.vo.ResponseReceiptVO;
import com.haizhou.enterprise.interfaces.vo.Result;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/enterprise/cases")
public class EnterpriseInboxController {

  private final EnterpriseInboxService inboxService;

  public EnterpriseInboxController(EnterpriseInboxService inboxService) {
    this.inboxService = inboxService;
  }

  @GetMapping
  public Result<EnterpriseInboxVO> listInbox(
      @RequestParam(defaultValue = "all") String nav,
      @RequestParam(required = false) String status,
      @RequestParam(required = false) String enterpriseName,
      @RequestParam(required = false, name = "q") String query,
      @RequestParam(defaultValue = "1") long page,
      @RequestParam(defaultValue = "20") long size,
      @AuthenticationPrincipal EnterprisePrincipal principal) {
    return Result.ok(
        inboxService.listInbox(nav, status, enterpriseName, query, page, size, principal));
  }

  @GetMapping("/by-token/{token}")
  public Result<EnterpriseCaseVO> getCaseByToken(
      @PathVariable String token, @AuthenticationPrincipal EnterprisePrincipal principal) {
    return Result.ok(inboxService.getCaseByToken(token, principal));
  }

  @GetMapping("/by-token/{token}/receipt")
  public Result<ResponseReceiptVO> getReceiptByToken(
      @PathVariable String token, @AuthenticationPrincipal EnterprisePrincipal principal) {
    return Result.ok(inboxService.getReceiptByToken(token, principal));
  }
}
