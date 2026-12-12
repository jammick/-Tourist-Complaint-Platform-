package com.haizhou.enterprise.interfaces.rest;

import com.haizhou.enterprise.application.idempotency.Idempotent;
import com.haizhou.enterprise.application.service.AttachmentAppService;
import com.haizhou.enterprise.application.service.ResponseSubmitAppService;
import com.haizhou.enterprise.infrastructure.security.EnterprisePrincipal;
import com.haizhou.enterprise.interfaces.dto.AiDecisionReq;
import com.haizhou.enterprise.interfaces.dto.SubmitResponseReq;
import com.haizhou.enterprise.interfaces.dto.TerminateNegotiationReq;
import com.haizhou.enterprise.interfaces.vo.AiAssistVO;
import com.haizhou.enterprise.interfaces.vo.EnterpriseCaseVO;
import com.haizhou.enterprise.interfaces.vo.Result;
import com.haizhou.enterprise.interfaces.vo.UploadedAttachmentVO;
import jakarta.validation.Valid;
import java.nio.charset.StandardCharsets;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/v1/enterprise/cases/by-token")
public class ResponseController {

  private final AttachmentAppService attachmentAppService;
  private final ResponseSubmitAppService responseSubmitAppService;

  public ResponseController(
      AttachmentAppService attachmentAppService,
      ResponseSubmitAppService responseSubmitAppService) {
    this.attachmentAppService = attachmentAppService;
    this.responseSubmitAppService = responseSubmitAppService;
  }

  @PostMapping(value = "/{token}/attachments", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
  public Result<UploadedAttachmentVO> uploadAttachment(
      @PathVariable String token,
      @RequestPart("file") MultipartFile file,
      @AuthenticationPrincipal EnterprisePrincipal principal) {
    return Result.ok(attachmentAppService.uploadAttachment(token, file, principal));
  }

  @Idempotent
  @PostMapping("/{token}/response")
  public Result<EnterpriseCaseVO> submitResponse(
      @PathVariable String token,
      @Valid @RequestBody SubmitResponseReq req,
      @AuthenticationPrincipal EnterprisePrincipal principal) {
    return Result.ok(responseSubmitAppService.submitResponse(token, req, principal));
  }

  @Idempotent
  @PostMapping("/{token}/terminate")
  public Result<EnterpriseCaseVO> terminateNegotiation(
      @PathVariable String token,
      @Valid @RequestBody TerminateNegotiationReq req,
      @AuthenticationPrincipal EnterprisePrincipal principal) {
    return Result.ok(responseSubmitAppService.terminateNegotiation(token, req, principal));
  }

  @PostMapping("/{token}/ai-decision")
  public Result<AiAssistVO> decideAiAssist(
      @PathVariable String token,
      @Valid @RequestBody AiDecisionReq req,
      @AuthenticationPrincipal EnterprisePrincipal principal) {
    return Result.ok(responseSubmitAppService.decideAiAssist(token, req, principal));
  }

  @GetMapping("/{token}/settlement/pdf")
  public ResponseEntity<byte[]> downloadSettlementPdf(
      @PathVariable String token, @AuthenticationPrincipal EnterprisePrincipal principal) {
    byte[] pdfBytes = responseSubmitAppService.renderSettlementPdf(token, principal);
    HttpHeaders headers = new HttpHeaders();
    headers.setContentType(MediaType.APPLICATION_PDF);
    headers.setContentDisposition(
        ContentDisposition.attachment()
            .filename("settlement-" + token + ".pdf", StandardCharsets.UTF_8)
            .build());
    return ResponseEntity.ok().headers(headers).body(pdfBytes);
  }
}
