package com.haizhou.tourist.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.haizhou.tourist.domain.exception.DomainRuleException;
import com.haizhou.tourist.domain.model.CaseStatus;
import com.haizhou.tourist.domain.model.ComplaintCategory;
import com.haizhou.tourist.domain.model.HaizhouDistrict;
import com.haizhou.tourist.domain.policy.CaseNoGenerator;
import com.haizhou.tourist.domain.policy.PhoneMaskPolicy;
import java.time.LocalDateTime;
import org.junit.jupiter.api.Test;

class CategoryAndMaskPolicyTest {

  private final PhoneMaskPolicy maskPolicy = new PhoneMaskPolicy();
  private final CaseNoGenerator caseNoGenerator = new CaseNoGenerator();

  @Test
  void shouldValidateUnifiedCategoriesDistrictsStatusesAndCaseNo() {
    assertThat(ComplaintCategory.VALID_CATEGORIES)
        .containsExactlyInAnyOrder("酒店住宿", "景区门票与OTA", "旅行社与导游", "餐饮购物", "旅游交通");
    assertThat(ComplaintCategory.isValid("酒店住宿")).isTrue();
    assertThat(ComplaintCategory.isValid("未知分类")).isFalse();

    assertThat(HaizhouDistrict.fromLabel("海州区")).isEqualTo(HaizhouDistrict.HAIZHOU);
    assertThatThrownBy(() -> HaizhouDistrict.fromLabel("未知区"))
        .isInstanceOf(DomainRuleException.class)
        .extracting("code")
        .isEqualTo("T-4001");

    assertThat(CaseStatus.fromLabel("待处理")).isEqualTo(CaseStatus.PENDING);
    assertThat(CaseStatus.fromLabel("协商中")).isEqualTo(CaseStatus.NEGOTIATING);
    assertThat(CaseStatus.fromLabel("已和解")).isEqualTo(CaseStatus.SETTLED);
    assertThat(CaseStatus.fromLabel("未达成")).isEqualTo(CaseStatus.UNSETTLED);

    String caseNo = caseNoGenerator.nextCaseNo(LocalDateTime.of(2026, 12, 12, 10, 0));
    assertThat(caseNo).matches("^HZ-202612-\\d{4}$");
  }

  @Test
  void shouldMaskPhonesCorrectly() {
    assertThat(maskPolicy.mask("13812345678")).isEqualTo("138****5678");
    assertThat(maskPolicy.mask("138-1234-5678")).isEqualTo("138****5678");
    assertThat(maskPolicy.mask("")).isEqualTo("未填写");
    assertThat(maskPolicy.mask(null)).isEqualTo("未填写");
  }
}
