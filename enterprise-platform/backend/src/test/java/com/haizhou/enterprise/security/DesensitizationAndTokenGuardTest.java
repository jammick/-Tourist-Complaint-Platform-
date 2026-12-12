package com.haizhou.enterprise.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.regex.Pattern;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class DesensitizationAndTokenGuardTest {

  private static final Pattern PLAIN_PHONE_REGEX = Pattern.compile("(?<!\\d)1[3-9]\\d{9}(?!\\d)");

  @Autowired private MockMvc mockMvc;

  @Test
  void shouldNeverLeakPlainPhoneOrLegacyAdminTermsAcrossWorkbenchEndpoints() throws Exception {
    MvcResult inboxRes =
        mockMvc
            .perform(get("/api/v1/enterprise/cases"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.counts.all").value(12))
            .andReturn();
    String inboxJson = inboxRes.getResponse().getContentAsString();
    assertThat(PLAIN_PHONE_REGEX.matcher(inboxJson).find())
        .as("Inbox response must not contain any 11-digit plaintext phone")
        .isFalse();
    assertThat(inboxJson).doesNotContain("文旅局");
    assertThat(inboxJson).doesNotContain("管辖");
    assertThat(inboxJson).doesNotContain("已移送");

    MvcResult detailRes =
        mockMvc
            .perform(get("/api/v1/enterprise/cases/by-token/demo-HZ-202612-0001"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.complainantPhoneMasked").value("138****5678"))
            .andExpect(jsonPath("$.data.settlementDoc.docNo").value("HZ-SETTLE-202612-0001"))
            .andReturn();
    String detailJson = detailRes.getResponse().getContentAsString();
    assertThat(PLAIN_PHONE_REGEX.matcher(detailJson).find())
        .as("Token detail response must not contain any 11-digit plaintext phone")
        .isFalse();

    MvcResult dashRes =
        mockMvc
            .perform(get("/api/v1/enterprise/dashboard/overview"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.kpis.total").value(12))
            .andReturn();
    assertThat(PLAIN_PHONE_REGEX.matcher(dashRes.getResponse().getContentAsString()).find())
        .isFalse();
  }

  @Test
  void shouldRejectInvalidOrMismatchedScopedToken() throws Exception {
    mockMvc
        .perform(get("/api/v1/enterprise/cases/by-token/forged-token-123"))
        .andExpect(status().isUnauthorized())
        .andExpect(jsonPath("$.code").value("E-4011"));

    mockMvc
        .perform(
            get("/api/v1/enterprise/cases/by-token/demo-HZ-202612-0001")
                .header("X-Enterprise-Token", "demo-HZ-202612-0002"))
        .andExpect(status().isForbidden())
        .andExpect(jsonPath("$.code").value("E-4031"));
  }
}
