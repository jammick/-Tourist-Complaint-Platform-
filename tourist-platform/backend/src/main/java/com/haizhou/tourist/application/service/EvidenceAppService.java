package com.haizhou.tourist.application.service;

import com.haizhou.tourist.domain.port.StorageProvider;
import com.haizhou.tourist.interfaces.advice.BizException;
import com.haizhou.tourist.interfaces.vo.EvidenceVO;
import java.io.IOException;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Set;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
public class EvidenceAppService {

  private static final long MAX_SIZE_BYTES = 10L * 1024L * 1024L;
  private static final Set<String> ALLOWED_MIME =
      Set.of("image/jpeg", "image/png", "image/webp", "application/pdf");
  private static final DateTimeFormatter TS_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");

  private final StorageProvider storageProvider;

  public EvidenceAppService(StorageProvider storageProvider) {
    this.storageProvider = storageProvider;
  }

  public EvidenceVO uploadEvidence(MultipartFile file, String kind, String title, String summary) {
    if (file == null || file.isEmpty()) {
      throw new BizException("T-4003", 400, "上传文件不能为空");
    }
    if (file.getSize() > MAX_SIZE_BYTES) {
      throw new BizException("T-4003", 400, "上传文件大小不能超过 10MB");
    }
    String contentType = file.getContentType();
    if (contentType == null || !ALLOWED_MIME.contains(contentType.toLowerCase())) {
      throw new BizException("T-4003", 400, "仅支持 JPG/PNG/WEBP 图片或 PDF 凭证文件");
    }

    String uid = "ev-" + UUID.randomUUID().toString().replace("-", "").substring(0, 10);
    String ext = resolveExtension(contentType);
    String objectKey = "tourist/" + uid + "." + ext;
    try {
      storageProvider.store(objectKey, file.getInputStream(), contentType, file.getSize());
    } catch (IOException ex) {
      throw new IllegalStateException("读取上传文件流失败", ex);
    }

    String resolvedTitle =
        (title != null && !title.isBlank())
            ? title.trim()
            : (file.getOriginalFilename() != null ? file.getOriginalFilename() : "举证凭证");
    String resolvedKind = (kind != null && !kind.isBlank()) ? kind.trim() : "photo";
    String resolvedSummary = (summary != null && !summary.isBlank()) ? summary.trim() : "游客端上传举证材料";
    return new EvidenceVO(
        uid,
        resolvedTitle,
        resolvedKind,
        resolvedSummary,
        LocalDateTime.now().format(TS_FMT),
        formatSize(file.getSize()),
        objectKey);
  }

  private String resolveExtension(String contentType) {
    return switch (contentType.toLowerCase()) {
      case "image/png" -> "png";
      case "image/webp" -> "webp";
      case "application/pdf" -> "pdf";
      default -> "jpg";
    };
  }

  private String formatSize(long bytes) {
    if (bytes >= 1024L * 1024L) {
      return String.format("%.1f MB", bytes / (1024.0 * 1024.0));
    }
    return Math.max(1L, bytes / 1024L) + " KB";
  }
}
