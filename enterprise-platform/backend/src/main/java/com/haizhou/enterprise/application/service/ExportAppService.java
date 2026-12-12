package com.haizhou.enterprise.application.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.haizhou.enterprise.infrastructure.persistence.entity.DesensitizedCasePO;
import com.haizhou.enterprise.interfaces.vo.DashboardOverviewVO;
import com.opencsv.CSVWriter;
import java.io.ByteArrayOutputStream;
import java.io.OutputStreamWriter;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;

@Service
public class ExportAppService {

  private final EnterpriseInboxService inboxService;
  private final DashboardQueryService dashboardQueryService;
  private final ObjectMapper objectMapper;

  public ExportAppService(
      EnterpriseInboxService inboxService,
      DashboardQueryService dashboardQueryService,
      ObjectMapper objectMapper) {
    this.inboxService = inboxService;
    this.dashboardQueryService = dashboardQueryService;
    this.objectMapper = objectMapper;
  }

  public byte[] exportCsv(String enterpriseName) {
    List<DesensitizedCasePO> all = inboxService.listAllDesensitized();
    List<DesensitizedCasePO> cases =
        (enterpriseName != null
                && !enterpriseName.isBlank()
                && !"ALL".equalsIgnoreCase(enterpriseName.trim()))
            ? all.stream().filter(c -> enterpriseName.trim().equals(c.getRespondentName())).toList()
            : all;
    try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
      out.write(new byte[] {(byte) 0xEF, (byte) 0xBB, (byte) 0xBF});
      try (CSVWriter writer = new CSVWriter(new OutputStreamWriter(out, StandardCharsets.UTF_8))) {
        writer.writeNext(new String[] {"工单编号", "标题", "涉及企业", "所在片区", "类型", "状态", "时限", "诉求金额"});
        for (DesensitizedCasePO c : cases) {
          writer.writeNext(
              new String[] {
                c.getCaseNo(),
                c.getTitle(),
                c.getRespondentName(),
                c.getDistrict(),
                c.getCategory(),
                c.getStatus(),
                c.getTimeText(),
                c.getClaimAmount() == null ? "0.00" : c.getClaimAmount().toPlainString()
              });
        }
      }
      return out.toByteArray();
    } catch (Exception ex) {
      throw new IllegalStateException("导出 CSV 台账失败", ex);
    }
  }

  public byte[] exportJson(String enterpriseName) {
    DashboardOverviewVO overview = dashboardQueryService.getOverview(enterpriseName);
    Map<String, Object> payload = new LinkedHashMap<>();
    payload.put("enterpriseName", overview.enterpriseName());
    payload.put("kpis", overview.kpis());
    payload.put("categoryStats", overview.categoryStats());
    payload.put("statusSegments", overview.statusSegments());
    payload.put("merchantRanks", overview.merchantRanks());
    try {
      return objectMapper.writerWithDefaultPrettyPrinter().writeValueAsBytes(payload);
    } catch (Exception ex) {
      throw new IllegalStateException("导出 JSON 指标失败", ex);
    }
  }
}
