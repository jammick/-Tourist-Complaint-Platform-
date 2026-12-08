package com.haizhou.admin.interfaces.rest;

import com.haizhou.admin.application.service.CaseWorkflowAppService;
import com.haizhou.admin.infrastructure.security.AdminPrincipal;
import com.haizhou.admin.interfaces.dto.AcceptAssignReq;
import com.haizhou.admin.interfaces.dto.AiDecisionReq;
import com.haizhou.admin.interfaces.dto.ClockPauseReq;
import com.haizhou.admin.interfaces.dto.MediationUpdateReq;
import com.haizhou.admin.interfaces.dto.RemarkReq;
import com.haizhou.admin.interfaces.dto.TransitionReq;
import com.haizhou.admin.interfaces.vo.CaseDetailVO;
import com.haizhou.admin.interfaces.vo.CaseListItemVO;
import com.haizhou.admin.interfaces.vo.PageResult;
import com.haizhou.admin.interfaces.vo.Result;
import com.haizhou.admin.interfaces.vo.RevealPhoneVO;
import jakarta.validation.Valid;
import java.nio.charset.StandardCharsets;
import java.util.List;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/admin/cases")
public class CaseManageController {

  private final CaseWorkflowAppService caseWorkflowAppService;

  public CaseManageController(CaseWorkflowAppService caseWorkflowAppService) {
    this.caseWorkflowAppService = caseWorkflowAppService;
  }

  @GetMapping
  @PreAuthorize("hasAnyRole('ACCEPTER','HANDLER','LEADER','ADMIN')")
  public Result<PageResult<CaseListItemVO>> listCases(
      @RequestParam(required = false) String status,
      @RequestParam(required = false) String urgency,
      @RequestParam(required = false) List<String> districts,
      @RequestParam(required = false) List<String> categories,
      @RequestParam(required = false, name = "q") String query,
      @RequestParam(defaultValue = "1") long page,
      @RequestParam(defaultValue = "20") long size) {
    return Result.ok(
        caseWorkflowAppService.listCases(
            status, urgency, districts, categories, query, page, size));
  }

  @GetMapping("/{id}")
  @PreAuthorize("hasAnyRole('ACCEPTER','HANDLER','LEADER','ADMIN')")
  public Result<CaseDetailVO> getCaseDetail(@PathVariable String id) {
    return Result.ok(caseWorkflowAppService.getCaseDetail(id));
  }

  @PostMapping("/{id}/reveal-phone")
  @PreAuthorize("hasAnyRole('ACCEPTER','HANDLER','ADMIN')")
  public Result<RevealPhoneVO> revealPhone(
      @PathVariable String id, @AuthenticationPrincipal AdminPrincipal principal) {
    return Result.ok(caseWorkflowAppService.revealPhone(id, principal));
  }

  @PostMapping("/{id}/accept-assign")
  @PreAuthorize("hasAnyRole('ACCEPTER','ADMIN')")
  public Result<CaseDetailVO> acceptAndAssign(
      @PathVariable String id,
      @Valid @RequestBody AcceptAssignReq req,
      @AuthenticationPrincipal AdminPrincipal principal) {
    return Result.ok(caseWorkflowAppService.acceptAndAssign(id, req, principal));
  }

  @PostMapping("/{id}/transition")
  @PreAuthorize("hasAnyRole('ACCEPTER','HANDLER','ADMIN')")
  public Result<CaseDetailVO> transition(
      @PathVariable String id,
      @Valid @RequestBody TransitionReq req,
      @AuthenticationPrincipal AdminPrincipal principal) {
    return Result.ok(caseWorkflowAppService.transition(id, req, principal));
  }

  @PostMapping("/{id}/clock/toggle-pause")
  @PreAuthorize("hasAnyRole('HANDLER','ADMIN')")
  public Result<CaseDetailVO> toggleClockPause(
      @PathVariable String id,
      @Valid @RequestBody ClockPauseReq req,
      @AuthenticationPrincipal AdminPrincipal principal) {
    return Result.ok(caseWorkflowAppService.toggleClockPause(id, req, principal));
  }

  @PostMapping("/{id}/timeline-notes")
  @PreAuthorize("hasAnyRole('ACCEPTER','HANDLER','LEADER','ADMIN')")
  public Result<CaseDetailVO> addTimelineNote(
      @PathVariable String id,
      @Valid @RequestBody RemarkReq req,
      @AuthenticationPrincipal AdminPrincipal principal) {
    return Result.ok(caseWorkflowAppService.addTimelineNote(id, req, principal));
  }

  @PatchMapping("/{id}/mediation")
  @PreAuthorize("hasAnyRole('HANDLER','ADMIN')")
  public Result<CaseDetailVO> updateMediation(
      @PathVariable String id,
      @Valid @RequestBody MediationUpdateReq req,
      @AuthenticationPrincipal AdminPrincipal principal) {
    return Result.ok(caseWorkflowAppService.updateMediation(id, req, principal));
  }

  @GetMapping("/{id}/mediation/pdf")
  @PreAuthorize("hasAnyRole('ACCEPTER','HANDLER','LEADER','ADMIN')")
  public ResponseEntity<byte[]> downloadMediationPdf(@PathVariable String id) {
    byte[] pdfBytes = caseWorkflowAppService.renderMediationPdf(id);
    HttpHeaders headers = new HttpHeaders();
    headers.setContentType(MediaType.APPLICATION_PDF);
    headers.setContentDisposition(
        ContentDisposition.inline()
            .filename("mediation-" + id + ".pdf", StandardCharsets.UTF_8)
            .build());
    return ResponseEntity.ok().headers(headers).body(pdfBytes);
  }

  @PostMapping("/{id}/ai-decision")
  @PreAuthorize("hasAnyRole('ACCEPTER','HANDLER','ADMIN')")
  public Result<CaseDetailVO> recordAiDecision(
      @PathVariable String id,
      @Valid @RequestBody AiDecisionReq req,
      @AuthenticationPrincipal AdminPrincipal principal) {
    return Result.ok(caseWorkflowAppService.recordAiDecision(id, req, principal));
  }
}
