package com.haizhou.enterprise.infrastructure.doc;

import com.lowagie.text.Document;
import com.lowagie.text.Element;
import com.lowagie.text.Font;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.pdf.BaseFont;
import com.lowagie.text.pdf.ColumnText;
import com.lowagie.text.pdf.PdfContentByte;
import com.lowagie.text.pdf.PdfGState;
import com.lowagie.text.pdf.PdfPageEventHelper;
import com.lowagie.text.pdf.PdfWriter;
import freemarker.template.Configuration;
import freemarker.template.Template;
import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.io.StringWriter;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Component;

@Component
public class SettlementPdfGenerator {

  private static final String WATERMARK_TEXT = "演示样例 · 双方自主协商协议";
  private static final List<String> CANDIDATE_CJK_FONTS =
      List.of(
          "C:\\Windows\\Fonts\\msyh.ttc,0",
          "C:\\Windows\\Fonts\\simsun.ttc,0",
          "C:\\Windows\\Fonts\\simhei.ttf",
          "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc,0",
          "/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc,0");

  private final Configuration freemarkerConfig;

  public SettlementPdfGenerator(Configuration freemarkerConfig) {
    this.freemarkerConfig = freemarkerConfig;
  }

  public byte[] generate(SettlementPdfModel model) {
    String renderedText = renderTemplate(model);
    try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
      Document document = new Document(PageSize.A4, 54, 54, 60, 60);
      PdfWriter writer = PdfWriter.getInstance(document, out);
      BaseFont baseFont = resolveBaseFont();
      writer.setPageEvent(new WatermarkPageEvent(baseFont));
      document.open();

      Font titleFont = new Font(baseFont, 18, Font.BOLD, new Color(9, 9, 11));
      Font bodyFont = new Font(baseFont, 11, Font.NORMAL, new Color(24, 24, 27));
      Font metaFont = new Font(baseFont, 9.5f, Font.NORMAL, new Color(82, 82, 91));

      Paragraph header = new Paragraph("涉旅消费争议协商和解协议书", titleFont);
      header.setAlignment(Element.ALIGN_CENTER);
      header.setSpacingAfter(12f);
      document.add(header);

      Paragraph meta =
          new Paragraph(
              "协议编号："
                  + model.docNo()
                  + "    工单编号："
                  + model.caseNo()
                  + "    日期："
                  + model.createdAt(),
              metaFont);
      meta.setAlignment(Element.ALIGN_CENTER);
      meta.setSpacingAfter(18f);
      document.add(meta);

      for (String line : renderedText.split("\\R")) {
        Paragraph p = new Paragraph(line.isEmpty() ? " " : line, bodyFont);
        p.setLeading(18f);
        p.setSpacingAfter(4f);
        document.add(p);
      }

      document.close();
      return out.toByteArray();
    } catch (Exception ex) {
      throw new IllegalStateException("协商和解协议书 PDF 生成失败", ex);
    }
  }

  private String renderTemplate(SettlementPdfModel model) {
    try {
      Template template = freemarkerConfig.getTemplate("settlement-a4.ftl");
      Map<String, Object> ctx = new HashMap<>();
      ctx.put("docNo", model.docNo());
      ctx.put("caseNo", model.caseNo());
      ctx.put("createdAt", model.createdAt());
      ctx.put("complainantName", model.complainantName());
      ctx.put("respondentName", model.respondentName());
      ctx.put("disputeSummary", model.disputeSummary());
      ctx.put("terms", model.terms());
      ctx.put("refundAmountFormatted", String.format("%,.2f", model.refundAmount()));
      ctx.put("signedStatus", model.signedStatus());
      ctx.put("touristSignedAt", model.touristSignedAt());
      StringWriter sw = new StringWriter();
      template.process(ctx, sw);
      return sw.toString();
    } catch (Exception ex) {
      throw new IllegalStateException("协商协议模板渲染失败", ex);
    }
  }

  private BaseFont resolveBaseFont() {
    for (String candidate : CANDIDATE_CJK_FONTS) {
      String filePath =
          candidate.contains(",") ? candidate.substring(0, candidate.indexOf(',')) : candidate;
      if (Files.exists(Path.of(filePath))) {
        try {
          return BaseFont.createFont(candidate, BaseFont.IDENTITY_H, BaseFont.EMBEDDED);
        } catch (Exception ignored) {
          // Try next candidate
        }
      }
    }
    try {
      return BaseFont.createFont(BaseFont.HELVETICA, BaseFont.WINANSI, BaseFont.NOT_EMBEDDED);
    } catch (Exception ex) {
      throw new IllegalStateException("无法加载 PDF 字体", ex);
    }
  }

  private static class WatermarkPageEvent extends PdfPageEventHelper {

    private final BaseFont baseFont;

    WatermarkPageEvent(BaseFont baseFont) {
      this.baseFont = baseFont;
    }

    @Override
    public void onEndPage(PdfWriter writer, Document document) {
      PdfContentByte canvas = writer.getDirectContentUnder();
      canvas.saveState();
      PdfGState gState = new PdfGState();
      gState.setFillOpacity(0.12f);
      canvas.setGState(gState);
      Font watermarkFont = new Font(baseFont, 26, Font.BOLD, new Color(113, 113, 122));
      Phrase phrase = new Phrase(WATERMARK_TEXT, watermarkFont);
      float pageWidth = document.getPageSize().getWidth();
      float pageHeight = document.getPageSize().getHeight();
      for (float y = 180; y < pageHeight; y += 220) {
        for (float x = 140; x < pageWidth; x += 260) {
          ColumnText.showTextAligned(canvas, Element.ALIGN_CENTER, phrase, x, y, 36);
        }
      }
      canvas.restoreState();
    }
  }

  public record SettlementPdfModel(
      String docNo,
      String caseNo,
      String createdAt,
      String complainantName,
      String respondentName,
      String disputeSummary,
      List<String> terms,
      BigDecimal refundAmount,
      String signedStatus,
      String touristSignedAt) {}
}
