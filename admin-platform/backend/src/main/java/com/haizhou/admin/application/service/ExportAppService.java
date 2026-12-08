package com.haizhou.admin.application.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.haizhou.admin.infrastructure.persistence.entity.ComplaintCasePO;
import com.haizhou.admin.interfaces.vo.DashboardOverviewVO;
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

  private final CaseWorkflowAppService caseWorkflowAppService;
  private final DashboardQueryService dashboardQueryService;
  private final ObjectMapper objectMapper;

  public ExportAppService(
      CaseWorkflowAppService caseWorkflowAppService,
      DashboardQueryService dashboardQueryService,
      ObjectMapper objectMapper) {
    this.caseWorkflowAppService = caseWorkflowAppService;
    this.dashboardQueryService = dashboardQueryService;
    this.objectMapper = objectMapper;
  }

  public byte[] exportCsv(String district) {
    List<ComplaintCasePO> cases = caseWorkflowAppService.listAllByFilter(district);
    try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
      out.write(new byte[] {(byte) 0xEF, (byte) 0xBB, (byte) 0xBF});
      try (CSVWriter writer = new CSVWriter(new OutputStreamWriter(out, StandardCharsets.UTF_8))) {
        writer.writeNext(new String[] {"编号", "标题", "区县", "类型", "状态", "时限", "诉求金额"});
        for (ComplaintCasePO c : cases) {
          writer.writeNext(
              new String[] {
                c.getCaseNo(),
                c.getTitle(),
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

  public byte[] exportJson(String district) {
    DashboardOverviewVO overview = dashboardQueryService.getOverview(district);
    Map<String, Object> payload = new LinkedHashMap<>();
    payload.put("district", overview.district());
    payload.put("kpis", overview.kpis());
    payload.put("districtStats", overview.districtStats());
    payload.put("categoryStats", overview.categoryStats());
    payload.put("statusSegments", overview.statusSegments());
    try {
      return objectMapper.writerWithDefaultPrettyPrinter().writeValueAsBytes(payload);
    } catch (Exception ex) {
      throw new IllegalStateException("导出 JSON 指标失败", ex);
    }
  }
}
