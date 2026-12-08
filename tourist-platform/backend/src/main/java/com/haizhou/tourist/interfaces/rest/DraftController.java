package com.haizhou.tourist.interfaces.rest;

import com.haizhou.tourist.application.service.DraftAppService;
import com.haizhou.tourist.infrastructure.security.TouristPrincipal;
import com.haizhou.tourist.interfaces.dto.SaveDraftReq;
import com.haizhou.tourist.interfaces.vo.DraftVO;
import com.haizhou.tourist.interfaces.vo.Result;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/tourist/drafts")
public class DraftController {

  private final DraftAppService draftAppService;

  public DraftController(DraftAppService draftAppService) {
    this.draftAppService = draftAppService;
  }

  @GetMapping("/current")
  public Result<DraftVO> getCurrentDraft(
      @RequestHeader(value = "X-Client-Key", required = false) String clientKey,
      @AuthenticationPrincipal TouristPrincipal principal) {
    return Result.ok(draftAppService.getCurrentDraft(resolveKey(clientKey, principal)));
  }

  @PutMapping("/current")
  public Result<DraftVO> saveCurrentDraft(
      @RequestHeader(value = "X-Client-Key", required = false) String clientKey,
      @AuthenticationPrincipal TouristPrincipal principal,
      @Valid @RequestBody SaveDraftReq req) {
    return Result.ok(draftAppService.saveCurrentDraft(resolveKey(clientKey, principal), req));
  }

  @DeleteMapping("/current")
  public Result<Void> deleteCurrentDraft(
      @RequestHeader(value = "X-Client-Key", required = false) String clientKey,
      @AuthenticationPrincipal TouristPrincipal principal) {
    draftAppService.deleteCurrentDraft(resolveKey(clientKey, principal));
    return Result.ok(null);
  }

  private String resolveKey(String clientKey, TouristPrincipal principal) {
    if (principal != null && principal.phone() != null) {
      return "phone:" + principal.phone();
    }
    return clientKey;
  }
}
