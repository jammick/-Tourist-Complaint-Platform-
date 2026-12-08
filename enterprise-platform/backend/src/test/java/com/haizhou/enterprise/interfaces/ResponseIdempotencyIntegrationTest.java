package com.haizhou.enterprise.interfaces;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.UUID;
import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.Order;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestMethodOrder;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
class ResponseIdempotencyIntegrationTest {

  @Autowired private MockMvc mockMvc;
  @Autowired private ObjectMapper objectMapper;
  @Autowired private JdbcTemplate jdbcTemplate;

  @Test
  @Order(1)
  void shouldValidateAttachmentTypesAndLimit() throws Exception {
    MockMultipartFile badFile =
        new MockMultipartFile("file", "script.sh", "text/x-shellscript", "echo hi".getBytes());
    mockMvc
        .perform(
            multipart("/api/v1/enterprise/cases/by-token/demo-HZ-202612-0002/attachments")
                .file(badFile))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.code").value("E-4003"));

    MockMultipartFile goodPdf =
        new MockMultipartFile(
            "file", "evidence.pdf", "application/pdf", "%PDF-1.4\n...".getBytes());
    mockMvc
        .perform(
            multipart("/api/v1/enterprise/cases/by-token/demo-HZ-202612-0002/attachments")
                .file(goodPdf))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data.mimeHint").value("pdf"));
  }

  @Test
  @Order(2)
  void shouldEnforceBusinessValidationRulesAndServerSideNormalization() throws Exception {
    // Statement < 15 chars -> E-4001
    mockMvc
        .perform(
            post("/api/v1/enterprise/cases/by-token/demo-HZ-202612-0002/response")
                .contentType(MediaType.APPLICATION_JSON)
                .content(
                    "{\"statement\":\"太短了\",\"settlementPlan\":\"full_refund\",\"proposedAmount\":1680,\"confirmedTruthful\":true}"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.code").value("E-4001"));

    // Partial refund exceeding claimAmount -> E-4002
    mockMvc
        .perform(
            post("/api/v1/enterprise/cases/by-token/demo-HZ-202612-0002/response")
                .contentType(MediaType.APPLICATION_JSON)
                .content(
                    "{\"statement\":\"已核实航司不可抗力证明，现提出部分退赔方案。\",\"settlementPlan\":\"partial_refund\",\"proposedAmount\":9999,\"confirmedTruthful\":true}"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.code").value("E-4002"));
  }

  @Test
  @Order(3)
  void shouldSubmitIdempotentlyNormalizeFullRefundAndBlockDuplicateSubmit() throws Exception {
    String idemKey = UUID.randomUUID().toString();
    // Client sends tampered proposedAmount=1.00 for full_refund; server must enforce
    // claimAmount=1680.00!
    String payload =
        "{\"statement\":\"已核实台风预警航变取消证明，我方同意免除全部违约扣费并全额退还订单款项。\",\"settlementPlan\":\"full_refund\",\"proposedAmount\":1.00,\"attachments\":[],\"confirmedTruthful\":true}";

    MvcResult first =
        mockMvc
            .perform(
                post("/api/v1/enterprise/cases/by-token/demo-HZ-202612-0002/response")
                    .header("Idempotency-Key", idemKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(payload))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.responseStatus").value("submitted"))
            .andExpect(jsonPath("$.data.status").value("调解中"))
            .andExpect(jsonPath("$.data.receipt.proposedAmount").value(1680.0))
            .andReturn();
    String firstReceiptNo =
        objectMapper
            .readTree(first.getResponse().getContentAsString())
            .path("data")
            .path("receipt")
            .path("receiptNo")
            .asText();

    // Replay with SAME Idempotency-Key returns identical receipt
    MvcResult replay =
        mockMvc
            .perform(
                post("/api/v1/enterprise/cases/by-token/demo-HZ-202612-0002/response")
                    .header("Idempotency-Key", idemKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(payload))
            .andExpect(status().isOk())
            .andReturn();
    String replayReceiptNo =
        objectMapper
            .readTree(replay.getResponse().getContentAsString())
            .path("data")
            .path("receipt")
            .path("receiptNo")
            .asText();
    assertThat(replayReceiptNo).isEqualTo(firstReceiptNo);

    // Query standalone receipt
    mockMvc
        .perform(get("/api/v1/enterprise/cases/by-token/demo-HZ-202612-0002/receipt"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data.receiptNo").value(firstReceiptNo));

    // Duplicate submit with DIFFERENT Idempotency-Key -> 409 E-4091
    mockMvc
        .perform(
            post("/api/v1/enterprise/cases/by-token/demo-HZ-202612-0002/response")
                .header("Idempotency-Key", UUID.randomUUID().toString())
                .contentType(MediaType.APPLICATION_JSON)
                .content(payload))
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.code").value("E-4091"));

    // Closed case HZ-202612-0007 -> 409 E-4092
    mockMvc
        .perform(
            post("/api/v1/enterprise/cases/by-token/demo-HZ-202612-0007/response")
                .header("Idempotency-Key", UUID.randomUUID().toString())
                .contentType(MediaType.APPLICATION_JSON)
                .content(payload))
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.code").value("E-4092"));
  }

  @Test
  @Order(4)
  void shouldIsolateIdempotencyByTokenAvoidReceiptCollisionAndResetDemoCleanly() throws Exception {
    // 1. Same Idempotency-Key across two DIFFERENT tokens must NOT leak cross-case responses
    String sharedIdemKey = UUID.randomUUID().toString();
    String payload6 =
        "{\"statement\":\"已核实云山栖云小筑民宿预订记录，同意退还房费差价及违约补偿。\",\"settlementPlan\":\"full_refund\",\"proposedAmount\":680,\"attachments\":[],\"confirmedTruthful\":true}";
    String payload10 =
        "{\"statement\":\"已核实途乐旅行网机酒套餐扣费明细，同意退还多扣手续费。\",\"settlementPlan\":\"full_refund\",\"proposedAmount\":940,\"attachments\":[],\"confirmedTruthful\":true}";

    mockMvc
        .perform(
            post("/api/v1/enterprise/cases/by-token/demo-HZ-202612-0006/response")
                .header("Idempotency-Key", sharedIdemKey)
                .contentType(MediaType.APPLICATION_JSON)
                .content(payload6))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data.id").value("HZ-202612-0006"));

    mockMvc
        .perform(
            post("/api/v1/enterprise/cases/by-token/demo-HZ-202612-0010/response")
                .header("Idempotency-Key", sharedIdemKey)
                .contentType(MediaType.APPLICATION_JSON)
                .content(payload10))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data.id").value("HZ-202612-0010"));

    // 2. Two cases sharing same last-4 suffix ('0815') responding on same day must not collide on
    // receipt_no
    jdbcTemplate.update(
        "INSERT INTO t_complaint_case (id, case_no, title, category, status, district, department_name, "
            + "department_reason, department_phone, respondent_name, respondent_type, respondent_address, "
            + "incident_date, claim_amount, summary, description, demands, complainant_name, complainant_phone_enc, "
            + "complainant_phone_masked, complainant_phone_hash, assignee_name, urgency, time_text, remaining_hours, "
            + "deadline_due_at, enterprise_token, version, deleted, created_at, updated_at) "
            + "VALUES (9911, 'HZ-2026-110815', '同后缀测试1', '酒店住宿', '处理中', '海州区', '海州区文旅局', "
            + "'', '0518-88012301', '海州酒店1', '酒店', '', '2026-12-08', 300.00, '摘要1', '详情1', '退费', "
            + "'测试1', 'v1:x', '138****0001', 'hash1', '陈明', 'normal', '剩余 50 天', 1200, "
            + "'2027-02-01 10:00:00', 'demo-HZ-2026-110815', 0, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)");
    jdbcTemplate.update(
        "INSERT INTO t_complaint_case (id, case_no, title, category, status, district, department_name, "
            + "department_reason, department_phone, respondent_name, respondent_type, respondent_address, "
            + "incident_date, claim_amount, summary, description, demands, complainant_name, complainant_phone_enc, "
            + "complainant_phone_masked, complainant_phone_hash, assignee_name, urgency, time_text, remaining_hours, "
            + "deadline_due_at, enterprise_token, version, deleted, created_at, updated_at) "
            + "VALUES (9912, 'HZ-2026-120815', '同后缀测试2', '酒店住宿', '处理中', '海州区', '海州区文旅局', "
            + "'', '0518-88012301', '海州酒店2', '酒店', '', '2026-12-08', 400.00, '摘要2', '详情2', '退费', "
            + "'测试2', 'v1:x', '138****0002', 'hash2', '陈明', 'normal', '剩余 50 天', 1200, "
            + "'2027-02-01 10:00:00', 'demo-HZ-2026-120815', 0, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)");

    MvcResult r1 =
        mockMvc
            .perform(
                post("/api/v1/enterprise/cases/by-token/demo-HZ-2026-110815/response")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(payload6))
            .andExpect(status().isOk())
            .andReturn();
    MvcResult r2 =
        mockMvc
            .perform(
                post("/api/v1/enterprise/cases/by-token/demo-HZ-2026-120815/response")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(payload10))
            .andExpect(status().isOk())
            .andReturn();
    String rec1 =
        objectMapper
            .readTree(r1.getResponse().getContentAsString())
            .path("data")
            .path("receipt")
            .path("receiptNo")
            .asText();
    String rec2 =
        objectMapper
            .readTree(r2.getResponse().getContentAsString())
            .path("data")
            .path("receipt")
            .path("receiptNo")
            .asText();
    assertThat(rec1).isNotBlank().isNotEqualTo(rec2);

    // 3. Demo reset restores status ('待受理' for 0002/0006, '处理中' for 0003/0010) and pending
    // responseStatus
    mockMvc.perform(post("/api/v1/enterprise/demo/reset")).andExpect(status().isOk());
    mockMvc
        .perform(get("/api/v1/enterprise/cases/by-token/demo-HZ-202612-0002"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data.status").value("待受理"))
        .andExpect(jsonPath("$.data.responseStatus").value("pending"));
    mockMvc
        .perform(get("/api/v1/enterprise/cases/by-token/demo-HZ-202612-0010"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data.status").value("处理中"))
        .andExpect(jsonPath("$.data.responseStatus").value("pending"));

    jdbcTemplate.update("DELETE FROM t_enterprise_response WHERE case_id IN (9911, 9912)");
    jdbcTemplate.update("DELETE FROM t_case_timeline WHERE case_id IN (9911, 9912)");
    jdbcTemplate.update("DELETE FROM t_complaint_case WHERE id IN (9911, 9912)");
  }
}
