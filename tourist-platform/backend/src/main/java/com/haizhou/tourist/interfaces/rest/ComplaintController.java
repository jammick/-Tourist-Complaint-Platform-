package com.haizhou.tourist.interfaces.rest;

import com.haizhou.tourist.application.idempotency.Idempotent;
import com.haizhou.tourist.application.service.ComplaintAppService;
import com.haizhou.tourist.application.service.EvaluationAppService;
import com.haizhou.tourist.application.service.MediationSignAppService;
import com.haizhou.tourist.infrastructure.security.TouristPrincipal;
import com.haizhou.tourist.interfaces.dto.CreateComplaintReq;
import com.haizhou.tourist.interfaces.dto.EvaluationReq;
import com.haizhou.tourist.interfaces.dto.MediationSignReq;
import com.haizhou.tourist.interfaces.dto.ReviewRequestReq;
import com.haizhou.tourist.interfaces.vo.ComplaintDetailVO;
import com.haizhou.tourist.interfaces.vo.ComplaintSummaryVO;
import com.haizhou.tourist.interfaces.vo.DepartmentPreviewVO;
import com.haizhou.tourist.interfaces.vo.PageResult;
import com.haizhou.tourist.interfaces.vo.Result;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/tourist/complaints")
public class ComplaintController {

  private final ComplaintAppService complaintAppService;
  private final MediationSignAppService mediationSignAppService;
  private final EvaluationAppService evaluationAppService;

  public ComplaintController(
      ComplaintAppService complaintAppService,
      MediationSignAppService mediationSignAppService,
      EvaluationAppService evaluationAppService) {
    this.complaintAppService = complaintAppService;
    this.mediationSignAppService = mediationSignAppService;
    this.evaluationAppService = evaluationAppService;
  }

  @Idempotent
  @PostMapping
  public Result<ComplaintDetailVO> createComplaint(@Valid @RequestBody CreateComplaintReq req) {
    return Result.ok(complaintAppService.createComplaint(req));
  }

  @GetMapping("/department-preview")
  public Result<DepartmentPreviewVO> previewDepartment(@RequestParam String district) {
    return Result.ok(complaintAppService.previewDepartment(district));
  }

  @GetMapping
  public Result<PageResult<ComplaintSummaryVO>> listComplaints(
      @RequestParam(required = false) String keyword,
      @RequestParam(required = false) String phone,
      @RequestParam(required = false) String status,
      @RequestParam(defaultValue = "1") long page,
      @RequestParam(defaultValue = "20") long size) {
    return Result.ok(complaintAppService.listComplaints(keyword, phone, status, page, size));
  }

  @GetMapping("/{caseNo}")
  public Result<ComplaintDetailVO> getComplaintDetail(@PathVariable String caseNo) {
    return Result.ok(complaintAppService.getComplaintDetail(caseNo));
  }

  @Idempotent
  @PostMapping("/{caseNo}/mediation/sign")
  public Result<ComplaintDetailVO> signMediation(
      @PathVariable String caseNo,
      @Valid @RequestBody MediationSignReq req,
      @AuthenticationPrincipal TouristPrincipal principal) {
    return Result.ok(mediationSignAppService.signMediation(caseNo, req, principal));
  }

  @Idempotent
  @PostMapping("/{caseNo}/evaluation")
  public Result<ComplaintDetailVO> submitEvaluation(
      @PathVariable String caseNo,
      @Valid @RequestBody EvaluationReq req,
      @AuthenticationPrincipal TouristPrincipal principal) {
    return Result.ok(evaluationAppService.submitEvaluation(caseNo, req, principal));
  }

  @Idempotent
  @PostMapping("/{caseNo}/review-request")
  public Result<ComplaintDetailVO> submitReviewRequest(
      @PathVariable String caseNo,
      @Valid @RequestBody ReviewRequestReq req,
      @AuthenticationPrincipal TouristPrincipal principal) {
    return Result.ok(evaluationAppService.submitReviewRequest(caseNo, req, principal));
  }
}
