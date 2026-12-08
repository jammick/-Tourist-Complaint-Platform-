package com.haizhou.enterprise.interfaces.rest;

import com.haizhou.enterprise.application.idempotency.Idempotent;
import com.haizhou.enterprise.application.service.AttachmentAppService;
import com.haizhou.enterprise.application.service.ResponseSubmitAppService;
import com.haizhou.enterprise.infrastructure.security.EnterprisePrincipal;
import com.haizhou.enterprise.interfaces.dto.SubmitResponseReq;
import com.haizhou.enterprise.interfaces.vo.EnterpriseCaseVO;
import com.haizhou.enterprise.interfaces.vo.Result;
import com.haizhou.enterprise.interfaces.vo.UploadedAttachmentVO;
import jakarta.validation.Valid;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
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
}
