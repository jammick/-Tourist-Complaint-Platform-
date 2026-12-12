package com.haizhou.enterprise.interfaces;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.nio.charset.StandardCharsets;
import java.util.UUID;
import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.Order;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestMethodOrder;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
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

  @Test
  @Order(1)
  void shouldValidateAttachmentTypesAndUploadEvidence() throws Exception {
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
  void shouldEnforceValidationRulesAndServerNormalization() throws Exception {
    mockMvc
        .perform(
            post("/api/v1/enterprise/cases/by-token/demo-HZ-202612-0002/response")
                .contentType(MediaType.APPLICATION_JSON)
                .content(
                    "{\"statement\":\"太短了\",\"settlementPlan\":\"full_refund\",\"proposedAmount\":520,\"confirmedTruthful\":true}"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.code").value("E-4001"));

    mockMvc
        .perform(
            post("/api/v1/enterprise/cases/by-token/demo-HZ-202612-0002/response")
                .contentType(MediaType.APPLICATION_JSON)
                .content(
                    "{\"statement\":\"已核实未核销记录，现提出部分退赔方案。\",\"settlementPlan\":\"partial_refund\",\"proposedAmount\":9999,\"confirmedTruthful\":true}"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.code").value("E-4002"));
  }

  @Test
  @Order(3)
  void shouldSubmitProposalGenerateAgreementAllowRevisionAndRenderPdf() throws Exception {
    String idemKey = UUID.randomUUID().toString();
    String fullPayload =
        "{\"statement\":\"已核实您名下2张联票全程未核销，同意免除规则限制为您办理全额原路退票。\",\"settlementPlan\":\"full_refund\",\"proposedAmount\":1.00,\"attachments\":[],\"confirmedTruthful\":true}";

    MvcResult first =
        mockMvc
            .perform(
                post("/api/v1/enterprise/cases/by-token/demo-HZ-202612-0002/response")
                    .header("Idempotency-Key", idemKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(fullPayload))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.status").value("协商中"))
            .andExpect(jsonPath("$.data.receipt.proposedAmount").value(520.0))
            .andExpect(jsonPath("$.data.settlementDoc.signedStatus").value("待确认"))
            .andExpect(jsonPath("$.data.settlementDoc.refundAmount").value(520.0))
            .andReturn();

    String firstReceiptNo =
        objectMapper
            .readTree(first.getResponse().getContentAsString())
            .path("data")
            .path("receipt")
            .path("receiptNo")
            .asText();

    // Same Idempotency-Key returns same receipt without incrementing revision
    mockMvc
        .perform(
            post("/api/v1/enterprise/cases/by-token/demo-HZ-202612-0002/response")
                .header("Idempotency-Key", idemKey)
                .contentType(MediaType.APPLICATION_JSON)
                .content(fullPayload))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data.receipt.receiptNo").value(firstReceiptNo))
        .andExpect(jsonPath("$.data.receipt.revisionNo").value(1));

    // Multi-round negotiation revision while in 协商中
    String revisedPayload =
        "{\"statement\":\"经双方沟通协商，先办理380元快速差价补偿到账，请您在线确认方案。\",\"settlementPlan\":\"partial_refund\",\"proposedAmount\":380.00,\"attachments\":[],\"confirmedTruthful\":true}";
    mockMvc
        .perform(
            post("/api/v1/enterprise/cases/by-token/demo-HZ-202612-0002/response")
                .header("Idempotency-Key", UUID.randomUUID().toString())
                .contentType(MediaType.APPLICATION_JSON)
                .content(revisedPayload))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data.status").value("协商中"))
        .andExpect(jsonPath("$.data.receipt.revisionNo").value(2))
        .andExpect(jsonPath("$.data.receipt.proposedAmount").value(380.0))
        .andExpect(jsonPath("$.data.settlementDoc.refundAmount").value(380.0));

    // Download A4 Settlement PDF
    byte[] pdfBytes =
        mockMvc
            .perform(get("/api/v1/enterprise/cases/by-token/demo-HZ-202612-0002/settlement/pdf"))
            .andExpect(status().isOk())
            .andReturn()
            .getResponse()
            .getContentAsByteArray();
    assertThat(new String(pdfBytes, 0, 5, StandardCharsets.US_ASCII)).isEqualTo("%PDF-");
  }

  @Test
  @Order(4)
  void shouldSupportRejectTerminateAiDecisionDashboardAndReset() throws Exception {
    // AI decision
    mockMvc
        .perform(
            post("/api/v1/enterprise/cases/by-token/demo-HZ-202612-0006/ai-decision")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"decision\":\"accepted\",\"modifiedNote\":\"采纳建议\"}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data.state").value("accepted"));

    // Enterprise rejects on 待处理 -> directly moves to 未达成
    String rejectPayload =
        "{\"statement\":\"经调取门店当日订房确认记录，该订单因消费者自行取消导致损失，无法同意全额退赔。\",\"settlementPlan\":\"reject\",\"proposedAmount\":999,\"attachments\":[],\"confirmedTruthful\":true}";
    mockMvc
        .perform(
            post("/api/v1/enterprise/cases/by-token/demo-HZ-202612-0006/response")
                .header("Idempotency-Key", UUID.randomUUID().toString())
                .contentType(MediaType.APPLICATION_JSON)
                .content(rejectPayload))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data.status").value("未达成"))
        .andExpect(jsonPath("$.data.receipt.proposedAmount").value(0.0));

    // Enterprise terminates while 协商中 -> moves to 未达成 and voids agreement
    mockMvc
        .perform(
            post("/api/v1/enterprise/cases/by-token/demo-HZ-202612-0008/terminate")
                .header("Idempotency-Key", UUID.randomUUID().toString())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"reason\":\"连续三次致电均未联系上消费者确认退款账户，本次终止线上协商。\"}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data.status").value("未达成"))
        .andExpect(jsonPath("$.data.settlementDoc.signedStatus").value("已作废"));

    // Dashboard overview + merchant filter + CSV export
    mockMvc
        .perform(get("/api/v1/enterprise/dashboard/overview"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data.kpis.total").value(12));

    mockMvc
        .perform(get("/api/v1/enterprise/dashboard/overview").param("enterpriseName", "悠游行旅游平台"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data.kpis.total").value(2));

    byte[] csv =
        mockMvc
            .perform(get("/api/v1/enterprise/dashboard/export").param("format", "csv"))
            .andExpect(status().isOk())
            .andReturn()
            .getResponse()
            .getContentAsByteArray();
    assertThat(new String(csv, StandardCharsets.UTF_8)).contains("工单编号");

    // Demo reset restores clean 12-case seed state
    mockMvc.perform(post("/api/v1/enterprise/demo/reset")).andExpect(status().isOk());
    mockMvc
        .perform(get("/api/v1/enterprise/cases/by-token/demo-HZ-202612-0002"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data.status").value("待处理"))
        .andExpect(jsonPath("$.data.responseStatus").value("pending"));
  }
}
