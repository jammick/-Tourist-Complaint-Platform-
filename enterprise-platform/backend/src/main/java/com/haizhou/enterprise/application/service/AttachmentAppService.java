package com.haizhou.enterprise.application.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.haizhou.enterprise.domain.port.StorageProvider;
import com.haizhou.enterprise.infrastructure.persistence.entity.CaseEvidencePO;
import com.haizhou.enterprise.infrastructure.persistence.entity.DesensitizedCasePO;
import com.haizhou.enterprise.infrastructure.persistence.mapper.CaseEvidenceMapper;
import com.haizhou.enterprise.infrastructure.security.EnterprisePrincipal;
import com.haizhou.enterprise.interfaces.advice.BizException;
import com.haizhou.enterprise.interfaces.vo.UploadedAttachmentVO;
import java.io.IOException;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Set;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
public class AttachmentAppService {

  private static final long MAX_SIZE_BYTES = 10L * 1024L * 1024L;
  private static final int MAX_ATTACHMENTS_PER_CASE = 5;
  private static final Set<String> ALLOWED_MIME =
      Set.of(
          "application/pdf",
          "image/jpeg",
          "image/png",
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
  private static final DateTimeFormatter TS_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");

  private final EnterpriseInboxService inboxService;
  private final CaseEvidenceMapper evidenceMapper;
  private final StorageProvider storageProvider;

  public AttachmentAppService(
      EnterpriseInboxService inboxService,
      CaseEvidenceMapper evidenceMapper,
      StorageProvider storageProvider) {
    this.inboxService = inboxService;
    this.evidenceMapper = evidenceMapper;
    this.storageProvider = storageProvider;
  }

  @Transactional
  public UploadedAttachmentVO uploadAttachment(
      String token, MultipartFile file, EnterprisePrincipal principal) {
    if (file == null || file.isEmpty()) {
      throw new BizException("E-4003", 400, "上传附件不能为空");
    }
    if (file.getSize() > MAX_SIZE_BYTES) {
      throw new BizException("E-4003", 400, "单个附件大小不能超过 10MB");
    }
    String contentType = file.getContentType();
    if (contentType == null || !ALLOWED_MIME.contains(contentType.toLowerCase())) {
      throw new BizException("E-4003", 400, "附件格式仅支持 PDF、JPG、PNG 或 DOCX");
    }

    DesensitizedCasePO casePo = inboxService.findByTokenAndVerifyScope(token, principal);
    if ("已和解".equals(casePo.getStatus()) || "未达成".equals(casePo.getStatus())) {
      throw new BizException("E-4092", 409, "工单已处于终态，不可再上传企业佐证");
    }
    Long existingCount =
        evidenceMapper.selectCount(
            new LambdaQueryWrapper<CaseEvidencePO>()
                .eq(CaseEvidencePO::getCaseId, casePo.getId())
                .eq(CaseEvidencePO::getSourceSide, "ENTERPRISE"));
    if (existingCount >= MAX_ATTACHMENTS_PER_CASE) {
      throw new BizException("E-4003", 400, "单案企业佐证附件最多上传 5 份");
    }

    String uid = "att-" + UUID.randomUUID().toString().replace("-", "").substring(0, 10);
    String ext = resolveExt(contentType);
    String storageKey = "enterprise/" + casePo.getCaseNo() + "/" + uid + "." + ext;
    try {
      storageProvider.store(storageKey, file.getInputStream(), contentType, file.getSize());
    } catch (IOException ex) {
      throw new IllegalStateException("读取上传附件失败", ex);
    }

    String fileName =
        file.getOriginalFilename() == null ? uid + "." + ext : file.getOriginalFilename();
    String nowStr = LocalDateTime.now().format(TS_FMT);
    String sizeLabel = formatSize(file.getSize());

    CaseEvidencePO evPo = new CaseEvidencePO();
    evPo.setEvidenceUid(uid);
    evPo.setCaseId(casePo.getId());
    evPo.setSourceSide("ENTERPRISE");
    evPo.setTitle(fileName);
    evPo.setKind(ext);
    evPo.setTypeLabel("企业佐证");
    evPo.setSummary("企业免登录应答端上传佐证材料");
    evPo.setFileName(fileName);
    evPo.setStorageKey(storageKey);
    evPo.setMimeType(contentType);
    evPo.setSizeBytes(file.getSize());
    evPo.setSizeLabel(sizeLabel);
    evPo.setCapturedAt(nowStr);
    evidenceMapper.insert(evPo);

    return new UploadedAttachmentVO(
        uid, fileName, sizeLabel, nowStr, resolveMimeHint(contentType), storageKey);
  }

  private String resolveExt(String contentType) {
    return switch (contentType.toLowerCase()) {
      case "application/pdf" -> "pdf";
      case "image/png" -> "png";
      case "application/vnd.openxmlformats-officedocument.wordprocessingml.document" -> "docx";
      default -> "jpg";
    };
  }

  private String resolveMimeHint(String contentType) {
    String lower = contentType.toLowerCase();
    if ("application/pdf".equals(lower)) {
      return "pdf";
    }
    if (lower.startsWith("image/")) {
      return "image";
    }
    return "document";
  }

  private String formatSize(long bytes) {
    if (bytes >= 1024L * 1024L) {
      return String.format("%.1f MB", bytes / (1024.0 * 1024.0));
    }
    return Math.max(1L, bytes / 1024L) + " KB";
  }
}
