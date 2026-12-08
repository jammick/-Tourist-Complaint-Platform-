package com.haizhou.tourist.interfaces.rest;

import com.haizhou.tourist.application.service.EvidenceAppService;
import com.haizhou.tourist.interfaces.vo.EvidenceVO;
import com.haizhou.tourist.interfaces.vo.Result;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/v1/tourist/evidences")
public class EvidenceController {

  private final EvidenceAppService evidenceAppService;

  public EvidenceController(EvidenceAppService evidenceAppService) {
    this.evidenceAppService = evidenceAppService;
  }

  @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
  public Result<EvidenceVO> uploadEvidence(
      @RequestPart("file") MultipartFile file,
      @RequestParam(required = false) String kind,
      @RequestParam(required = false) String title,
      @RequestParam(required = false) String summary) {
    return Result.ok(evidenceAppService.uploadEvidence(file, kind, title, summary));
  }
}
