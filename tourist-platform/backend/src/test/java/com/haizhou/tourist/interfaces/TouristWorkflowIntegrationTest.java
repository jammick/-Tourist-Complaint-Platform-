package com.haizhou.tourist.interfaces;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.haizhou.tourist.domain.policy.WorkingDayCalculator;
import com.haizhou.tourist.domain.port.SmsProvider;
import com.haizhou.tourist.infrastructure.sms.AliyunSmsProvider;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.Order;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestMethodOrder;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
class TouristWorkflowIntegrationTest {

  @Autowired private MockMvc mockMvc;
  @Autowired private ObjectMapper objectMapper;

  @Test
  @Order(1)
  void shouldAuthenticateAndManageDraftAndUploadEvidence() throws Exception {
    mockMvc
        .perform(
            post("/api/v1/tourist/auth/sms-code")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"phone\":\"13812345678\"}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data.sent").value(true))
        .andExpect(jsonPath("$.data.demoHint").value("123456"));

    mockMvc
        .perform(
            post("/api/v1/tourist/auth/verify")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"phone\":\"13812345678\",\"code\":\"000000\"}"))
        .andExpect(status().isUnauthorized())
        .andExpect(jsonPath("$.code").value("T-4011"));

    mockMvc
        .perform(
            put("/api/v1/tourist/drafts/current")
                .header("X-Client-Key", "device-demo-1")
                .contentType(MediaType.APPLICATION_JSON)
                .content(
                    "{\"step\":2,\"narrative\":\"酒店无窗\",\"category\":\"酒店住宿\",\"district\":\"海州区\",\"complainantPhone\":\"13812345678\",\"consentChecked\":true}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data.complainantPhoneMasked").value("138****5678"));

    mockMvc
        .perform(get("/api/v1/tourist/drafts/current").header("X-Client-Key", "device-demo-1"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data.step").value(2));

    mockMvc
        .perform(delete("/api/v1/tourist/drafts/current").header("X-Client-Key", "device-demo-1"))
        .andExpect(status().isOk());

    MockMultipartFile badFile =
        new MockMultipartFile("file", "bad.exe", "application/octet-stream", "abc".getBytes());
    mockMvc
        .perform(multipart("/api/v1/tourist/evidences/upload").file(badFile))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.code").value("T-4003"));

    MockMultipartFile goodFile =
        new MockMultipartFile("file", "room.png", "image/png", new byte[] {1, 2, 3, 4});
    mockMvc
        .perform(
            multipart("/api/v1/tourist/evidences/upload").file(goodFile).param("kind", "photo"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data.storageKey").isNotEmpty());
  }

  @Test
  @Order(2)
  void shouldCreateComplaintIdempotentlyAndFilterInternalTimeline() throws Exception {
    mockMvc
        .perform(get("/api/v1/tourist/complaints/department-preview").param("district", "滨湖区"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data.departmentPhone").value("0518-88032301"));

    // Consent missing -> T-4002
    mockMvc
        .perform(
            post("/api/v1/tourist/complaints")
                .contentType(MediaType.APPLICATION_JSON)
                .content(
                    "{\"category\":\"酒店住宿\",\"district\":\"海州区\",\"description\":\"房间无窗\",\"complainantName\":\"林女士\",\"complainantPhone\":\"13812345678\",\"consentChecked\":false}"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.code").value("T-4002"));

    String idemKey = UUID.randomUUID().toString();
    String body =
        "{\"title\":\"海景房货不对板\",\"category\":\"酒店住宿\",\"district\":\"海州区\",\"respondentName\":\"海州蓝湾大酒店\",\"claimAmount\":680.00,\"description\":\"预订海景房实际无窗\",\"demands\":\"退还差价680元\",\"complainantName\":\"林女士\",\"complainantPhone\":\"13812345678\",\"consentChecked\":true}";

    MvcResult first =
        mockMvc
            .perform(
                post("/api/v1/tourist/complaints")
                    .header("Idempotency-Key", idemKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(body))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.status").value("待受理"))
            .andExpect(jsonPath("$.data.complainantPhoneMasked").value("138****5678"))
            .andReturn();
    String createdId =
        objectMapper
            .readTree(first.getResponse().getContentAsString())
            .path("data")
            .path("id")
            .asText();
    assertThat(first.getResponse().getContentAsString()).doesNotContain("13812345678");

    MvcResult replay =
        mockMvc
            .perform(
                post("/api/v1/tourist/complaints")
                    .header("Idempotency-Key", idemKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(body))
            .andExpect(status().isOk())
            .andReturn();
    String replayId =
        objectMapper
            .readTree(replay.getResponse().getContentAsString())
            .path("data")
            .path("id")
            .asText();
    assertThat(replayId).isEqualTo(createdId);

    // Query by phone hash
    mockMvc
        .perform(get("/api/v1/tourist/complaints").param("phone", "13812345678"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data.total").value(1));

    // Seed case HZ-202612-0001 has an INTERNAL timeline entry tl-102 that MUST be hidden from
    // tourist!
    MvcResult detail0001 =
        mockMvc
            .perform(get("/api/v1/tourist/complaints/HZ-202612-0001"))
            .andExpect(status().isOk())
            .andReturn();
    String detailJson = detail0001.getResponse().getContentAsString();
    assertThat(detailJson).doesNotContain("完成初审信息提取");
    assertThat(detailJson).doesNotContain("13819205678");
  }

  @Test
  @Order(3)
  void shouldRequireJwtToSignMediationEvaluateAndRequestReview() throws Exception {
    // Unauthenticated sign -> 401 T-4011
    mockMvc
        .perform(
            post("/api/v1/tourist/complaints/HZ-202612-0004/mediation/sign")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"signatureDataUrl\":\"data:image/png;base64,iVBORw0KGgo=\"}"))
        .andExpect(status().isUnauthorized())
        .andExpect(jsonPath("$.code").value("T-4011"));

    // Obtain JWT
    MvcResult verifyRes =
        mockMvc
            .perform(
                post("/api/v1/tourist/auth/verify")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{\"phone\":\"13766014490\",\"code\":\"123456\"}"))
            .andExpect(status().isOk())
            .andReturn();
    String token =
        objectMapper
            .readTree(verifyRes.getResponse().getContentAsString())
            .path("data")
            .path("accessToken")
            .asText();

    // Sign mediation on case 0004 (currently 调解中)
    mockMvc
        .perform(
            post("/api/v1/tourist/complaints/HZ-202612-0004/mediation/sign")
                .header("Authorization", "Bearer " + token)
                .header("Idempotency-Key", UUID.randomUUID().toString())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"signatureDataUrl\":\"data:image/png;base64,iVBORw0KGgo=\"}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data.status").value("已结案"))
        .andExpect(jsonPath("$.data.mediation.signed").value(true));

    // Submit evaluation
    mockMvc
        .perform(
            post("/api/v1/tourist/complaints/HZ-202612-0004/evaluation")
                .header("Authorization", "Bearer " + token)
                .header("Idempotency-Key", UUID.randomUUID().toString())
                .contentType(MediaType.APPLICATION_JSON)
                .content(
                    "{\"speedRating\":5,\"attitudeRating\":5,\"resultRating\":5,\"comment\":\"办理高效\"}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data.evaluation.submitted").value(true));

    // Duplicate evaluation with different Idempotency-Key -> T-4091
    mockMvc
        .perform(
            post("/api/v1/tourist/complaints/HZ-202612-0004/evaluation")
                .header("Authorization", "Bearer " + token)
                .header("Idempotency-Key", UUID.randomUUID().toString())
                .contentType(MediaType.APPLICATION_JSON)
                .content(
                    "{\"speedRating\":4,\"attitudeRating\":4,\"resultRating\":4,\"comment\":\"再次评价\"}"))
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.code").value("T-4091"));

    // Submit review request on closed case
    mockMvc
        .perform(
            post("/api/v1/tourist/complaints/HZ-202612-0004/review-request")
                .header("Authorization", "Bearer " + token)
                .header("Idempotency-Key", UUID.randomUUID().toString())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"reviewReason\":\"希望进一步核实退票时效\"}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data.evaluation.reviewRequested").value(true));
  }

  @Test
  @Order(4)
  void shouldAllowDraftResaveAfterDeleteBlockIdorAndSupportProdAliyunSmsBean() throws Exception {
    // 1. Delete & re-save draft with same X-Client-Key must NOT hit DuplicateKeyException
    mockMvc
        .perform(
            put("/api/v1/tourist/drafts/current")
                .header("X-Client-Key", "device-recreate-1")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"step\":1,\"narrative\":\"第一次草稿\",\"consentChecked\":false}"))
        .andExpect(status().isOk());
    mockMvc
        .perform(
            delete("/api/v1/tourist/drafts/current").header("X-Client-Key", "device-recreate-1"))
        .andExpect(status().isOk());
    mockMvc
        .perform(
            put("/api/v1/tourist/drafts/current")
                .header("X-Client-Key", "device-recreate-1")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"step\":2,\"narrative\":\"删除后重建草稿\",\"consentChecked\":true}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.data.step").value(2));

    // 2. Another tourist phone MUST be blocked (403 T-4031) from signing/evaluating/reviewing 0004
    // or 0007
    MvcResult otherVerify =
        mockMvc
            .perform(
                post("/api/v1/tourist/auth/verify")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{\"phone\":\"13900001111\",\"code\":\"123456\"}"))
            .andExpect(status().isOk())
            .andReturn();
    String otherToken =
        objectMapper
            .readTree(otherVerify.getResponse().getContentAsString())
            .path("data")
            .path("accessToken")
            .asText();

    mockMvc
        .perform(
            post("/api/v1/tourist/complaints/HZ-202612-0008/mediation/sign")
                .header("Authorization", "Bearer " + otherToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"signatureDataUrl\":\"data:image/png;base64,iVBORw0KGgo=\"}"))
        .andExpect(status().isForbidden())
        .andExpect(jsonPath("$.code").value("T-4031"));

    mockMvc
        .perform(
            post("/api/v1/tourist/complaints/HZ-202612-0007/evaluation")
                .header("Authorization", "Bearer " + otherToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"speedRating\":1,\"attitudeRating\":1,\"resultRating\":1}"))
        .andExpect(status().isForbidden())
        .andExpect(jsonPath("$.code").value("T-4031"));

    mockMvc
        .perform(
            post("/api/v1/tourist/complaints/HZ-202612-0007/review-request")
                .header("Authorization", "Bearer " + otherToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"reviewReason\":\"非本人尝试恶意提交复核申请\"}"))
        .andExpect(status().isForbidden())
        .andExpect(jsonPath("$.code").value("T-4031"));

    // 3. WorkingDayCalculator skips weekend + holiday and honors workday
    WorkingDayCalculator calc = new WorkingDayCalculator();
    LocalDateTime due =
        calc.addWorkingDays(
            LocalDateTime.of(2026, 12, 4, 15, 0), 2, Set.of(LocalDate.of(2026, 12, 7)), Set.of());
    assertThat(due).isEqualTo(LocalDateTime.of(2026, 12, 9, 15, 0));

    // 4. prod haizhou.sms.type=aliyun resolves AliyunSmsProvider cleanly
    new ApplicationContextRunner()
        .withUserConfiguration(AliyunSmsProvider.class)
        .withPropertyValues("haizhou.sms.type=aliyun")
        .run(
            ctx -> {
              assertThat(ctx).hasSingleBean(SmsProvider.class);
              ctx.getBean(SmsProvider.class).sendVerificationCode("13812345678", "654321");
            });
  }
}
