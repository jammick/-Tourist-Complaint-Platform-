package com.haizhou.enterprise.interfaces.vo;

import java.util.List;

public record EvidencePreviewVO(
    String id,
    String title,
    String category,
    String uploadedAt,
    String fileSize,
    String summary,
    PreviewMeta previewMeta) {

  public record PreviewMeta(
      String docNo, String issuer, String highlight, List<String> detailLines) {}
}
