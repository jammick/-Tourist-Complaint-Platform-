package com.haizhou.admin.interfaces;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.haizhou.admin.application.service.HolidayCalendarService;
import java.time.LocalDate;
import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.Order;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestMethodOrder;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
class AdminWorkflowIntegrationTest {

  @Autowired private MockMvc mockMvc;
  @Autowired private ObjectMapper objectMapper;
  @Autowired private JdbcTemplate jdbcTemplate;
  @Autowired private HolidayCalendarService holidayCalendarService;

  @Test
  @Order(1)
  void shouldListCasesAndProtectPhoneInDetailView() throws Exception {
    MvcResult listRes =
        mockMvc
            .perform(get("/api/v1/admin/cases").param("page", "1").param("size", "20"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.code").value("OK"))
            .andExpect(jsonPath("$.data.total").value(12))
            .andReturn();
    assertThat(listRes.getResponse().getContentAsString()).doesNotContain("13958212041");

    MvcResult detailRes =
        mockMvc
            .perform(get("/api/v1/admin/cases/HZ-202612-0002"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.complainantPhoneMasked").value("139****2041"))
            .andExpect(jsonPath("$.data.status").value("待受理"))
            .andReturn();
    assertThat(detailRes.getResponse().getContentAsString()).doesNotContain("13958212041");
  }

  @Test
  @Order(2)
  void shouldRevealPlainPhoneWithAuditTrailAndBlockLeader() throws Exception {
    mockMvc
        .perform(
            post("/api/v1/admin/cases/HZ-202612-0002/reveal-phone").header("X-Admin-Role", "督办领导"))
        .andExpect(status().isForbidden())
        .andExpect(jsonPath("$.code").value("A-4031"));

    mockMvc
        .perform(
            post("/api/v1/admin/cases/HZ-202612-0002/reveal-phone")
                .header("X-Admin-Role", "受理员")
                .header("X-Admin-Actor", "王芳"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data.complainantPhoneFull").value("13958212041"));

    mockMvc
        .perform(
            get("/api/v1/admin/audit-logs")
                .param("caseNo", "HZ-202612-0002")
                .header("X-Admin-Role", "督办领导"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data.records[0].actionType").value("REVEAL_PHONE"))
        .andExpect(jsonPath("$.data.records[0].operatorName").value("王芳"));
  }

  @Test
  @Order(3)
  void shouldRejectLeaderStateChangesButAllowSupervisoryNote() throws Exception {
    mockMvc
        .perform(
            post("/api/v1/admin/cases/HZ-202612-0002/accept-assign")
                .header("X-Admin-Role", "督办领导")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"district\":\"滨湖区\",\"assignee\":\"周敏（滨湖区文旅局）\",\"version\":0}"))
        .andExpect(status().isForbidden())
        .andExpect(jsonPath("$.code").value("A-4031"));

    mockMvc
        .perform(
            post("/api/v1/admin/cases/HZ-202612-0002/timeline-notes")
                .header("X-Admin-Role", "督办领导")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"action\":\"领导批示\",\"detail\":\"请滨湖区按首接负责制加快核查处置。\"}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data.timeline[?(@.action=='领导批示')]").isNotEmpty());
  }

  @Test
  @Order(4)
  void shouldExecuteFullLifecycleWithOptimisticLockPauseMediationAndPdf() throws Exception {
    // 1. Accept & assign case 0002
    MvcResult acceptRes =
        mockMvc
            .perform(
                post("/api/v1/admin/cases/HZ-202612-0002/accept-assign")
                    .header("X-Admin-Role", "受理员")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{\"district\":\"滨湖区\",\"assignee\":\"周敏（滨湖区文旅局）\",\"version\":0}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.status").value("处理中"))
            .andExpect(jsonPath("$.data.version").value(1))
            .andReturn();

    // 2. Stale version should fail with A-4091
    mockMvc
        .perform(
            post("/api/v1/admin/cases/HZ-202612-0002/transition")
                .header("X-Admin-Role", "承办员")
                .contentType(MediaType.APPLICATION_JSON)
                .content(
                    "{\"nextStatus\":\"调解中\",\"actionLabel\":\"转入调解\",\"reason\":\"核查完成\",\"version\":0}"))
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.code").value("A-4091"));

    JsonNode detail =
        objectMapper.readTree(acceptRes.getResponse().getContentAsString()).path("data");
    int version = detail.path("version").asInt();

    // 3. Pause clock
    MvcResult pauseRes =
        mockMvc
            .perform(
                post("/api/v1/admin/cases/HZ-202612-0002/clock/toggle-pause")
                    .header("X-Admin-Role", "承办员")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{\"reason\":\"第三方航变真实性核验\",\"version\":" + version + "}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.clockPaused").value(true))
            .andReturn();
    version =
        objectMapper
            .readTree(pauseRes.getResponse().getContentAsString())
            .path("data")
            .path("version")
            .asInt();

    // 4. Resume clock
    MvcResult resumeRes =
        mockMvc
            .perform(
                post("/api/v1/admin/cases/HZ-202612-0002/clock/toggle-pause")
                    .header("X-Admin-Role", "承办员")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{\"version\":" + version + "}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.clockPaused").value(false))
            .andReturn();
    version =
        objectMapper
            .readTree(resumeRes.getResponse().getContentAsString())
            .path("data")
            .path("version")
            .asInt();

    // 5. Update mediation refund & download watermarked PDF
    int medVersion =
        objectMapper
            .readTree(resumeRes.getResponse().getContentAsString())
            .path("data")
            .path("mediation")
            .path("version")
            .asInt();
    mockMvc
        .perform(
            patch("/api/v1/admin/cases/HZ-202612-0002/mediation")
                .header("X-Admin-Role", "承办员")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"refundAmount\":1680.00,\"version\":" + medVersion + "}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data.mediation.refundAmount").value(1680.0));

    MvcResult pdfRes =
        mockMvc
            .perform(get("/api/v1/admin/cases/HZ-202612-0002/mediation/pdf"))
            .andExpect(status().isOk())
            .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PDF))
            .andReturn();
    byte[] pdfBytes = pdfRes.getResponse().getContentAsByteArray();
    assertThat(new String(pdfBytes, 0, 5)).isEqualTo("%PDF-");

    // 6. Reject close without >=4 char reason
    mockMvc
        .perform(
            post("/api/v1/admin/cases/HZ-202612-0002/transition")
                .header("X-Admin-Role", "承办员")
                .contentType(MediaType.APPLICATION_JSON)
                .content(
                    "{\"nextStatus\":\"已结案\",\"actionLabel\":\"结案归档\",\"reason\":\"结案\",\"version\":"
                        + version
                        + "}"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.code").value("A-4002"));

    // 7. Close with valid reason
    MvcResult closeRes =
        mockMvc
            .perform(
                post("/api/v1/admin/cases/HZ-202612-0002/transition")
                    .header("X-Admin-Role", "承办员")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(
                        "{\"nextStatus\":\"已结案\",\"actionLabel\":\"结案归档\",\"reason\":\"双方达成全额退款协议并履行完毕\",\"version\":"
                            + version
                            + "}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.status").value("已结案"))
            .andReturn();
    version =
        objectMapper
            .readTree(closeRes.getResponse().getContentAsString())
            .path("data")
            .path("version")
            .asInt();

    // 8. Re-opening closed case fails with A-4092
    mockMvc
        .perform(
            post("/api/v1/admin/cases/HZ-202612-0002/transition")
                .header("X-Admin-Role", "系统管理员")
                .contentType(MediaType.APPLICATION_JSON)
                .content(
                    "{\"nextStatus\":\"调解中\",\"actionLabel\":\"重开调解\",\"reason\":\"尝试重开已结案案件\",\"version\":"
                        + version
                        + "}"))
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.code").value("A-4092"));
  }

  @Test
  @Order(5)
  void shouldQueryDashboardExportAndResetDemoData() throws Exception {
    mockMvc
        .perform(get("/api/v1/admin/dashboard/overview"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data.kpis.total").value(12))
        .andExpect(jsonPath("$.data.districtStats.length()").value(3));

    mockMvc
        .perform(
            get("/api/v1/admin/dashboard/export").param("format", "csv").param("district", "海州区"))
        .andExpect(status().isOk())
        .andExpect(header().string("Content-Type", "text/csv;charset=UTF-8"));

    mockMvc
        .perform(get("/api/v1/admin/dashboard/export").param("format", "json"))
        .andExpect(status().isOk())
        .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON));

    mockMvc
        .perform(post("/api/v1/admin/demo/reset"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data.reset").value(true));

    mockMvc
        .perform(get("/api/v1/admin/cases/HZ-202612-0002"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data.status").value("待受理"));
  }

  @Test
  @Order(6)
  void shouldPopulateAuditCaseIdOnNumericIdFilterAllAndReflectExternalInsertsInDashboard()
      throws Exception {
    // 1. Numeric ID revealPhone still logs case_id and case_no in t_audit_log
    mockMvc
        .perform(
            post("/api/v1/admin/cases/1002/reveal-phone")
                .header("X-Admin-Role", "受理员")
                .header("X-Admin-Actor", "王芳"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data.caseNo").value("HZ-202612-0002"));

    Long loggedCaseId =
        jdbcTemplate.queryForObject(
            "SELECT case_id FROM t_audit_log WHERE case_no = 'HZ-202612-0002' ORDER BY id DESC LIMIT 1",
            Long.class);
    assertThat(loggedCaseId).isEqualTo(1002L);

    // 2. status=全部 & urgency=all should not filter out cases
    mockMvc
        .perform(get("/api/v1/admin/cases").param("status", "全部").param("urgency", "all"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data.total").value(12));

    // 3. HolidayCalendarService loads statutory holidays from t_sys_holiday
    var calendar = holidayCalendarService.loadCalendar();
    assertThat(calendar.isExplicitHoliday(LocalDate.of(2026, 10, 1))).isTrue();
    assertThat(calendar.isExplicitWorkday(LocalDate.of(2026, 10, 10))).isTrue();

    // 4. Dashboard overview must immediately reflect external DB inserts (e.g. from
    // tourist-service)
    mockMvc
        .perform(get("/api/v1/admin/dashboard/overview"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data.kpis.total").value(12));

    jdbcTemplate.update(
        "INSERT INTO t_complaint_case (id, case_no, title, category, status, district, department_name, "
            + "department_reason, department_phone, respondent_name, respondent_type, respondent_address, "
            + "incident_date, claim_amount, summary, description, demands, complainant_name, complainant_phone_enc, "
            + "complainant_phone_masked, complainant_phone_hash, assignee_name, urgency, time_text, remaining_hours, "
            + "deadline_due_at, enterprise_token, version, deleted, created_at, updated_at) "
            + "VALUES (9901, 'HZ-2026-110815', '外部测试案件1', '酒店住宿', '待受理', '海州区', '海州区文旅局', "
            + "'', '0518-88012301', '海州酒店A', '酒店', '', '2026-12-08', 500.00, '摘要', '详情', '退费', "
            + "'测试人', 'v1:x', '138****0001', 'hash1', '待分派', 'normal', '剩余 2 工作日', 48, "
            + "'2026-12-10 10:00:00', 'demo-HZ-2026-110815', 0, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)");

    jdbcTemplate.update(
        "INSERT INTO t_complaint_case (id, case_no, title, category, status, district, department_name, "
            + "department_reason, department_phone, respondent_name, respondent_type, respondent_address, "
            + "incident_date, claim_amount, summary, description, demands, complainant_name, complainant_phone_enc, "
            + "complainant_phone_masked, complainant_phone_hash, assignee_name, urgency, time_text, remaining_hours, "
            + "deadline_due_at, enterprise_token, version, deleted, created_at, updated_at) "
            + "VALUES (9902, 'HZ-2026-120815', '外部测试案件2', '酒店住宿', '待受理', '海州区', '海州区文旅局', "
            + "'', '0518-88012301', '海州酒店B', '酒店', '', '2026-12-08', 600.00, '摘要', '详情', '退费', "
            + "'测试人2', 'v1:x', '138****0002', 'hash2', '待分派', 'normal', '剩余 2 工作日', 48, "
            + "'2026-12-10 10:00:00', 'demo-HZ-2026-120815', 0, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)");

    mockMvc
        .perform(get("/api/v1/admin/dashboard/overview"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data.kpis.total").value(14));

    // 5. Two cases with same last-4 suffix ('0815') must get unique mediation docNo without
    // DuplicateKeyException
    mockMvc
        .perform(
            post("/api/v1/admin/cases/HZ-2026-110815/accept-assign")
                .header("X-Admin-Role", "受理员")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"district\":\"海州区\",\"assignee\":\"陈明\",\"version\":0}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data.mediation.docNo").isNotEmpty());

    mockMvc
        .perform(
            post("/api/v1/admin/cases/HZ-2026-120815/accept-assign")
                .header("X-Admin-Role", "受理员")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"district\":\"海州区\",\"assignee\":\"陈明\",\"version\":0}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data.mediation.docNo").isNotEmpty());

    // Restore clean demo state
    mockMvc.perform(post("/api/v1/admin/demo/reset")).andExpect(status().isOk());
  }
}
