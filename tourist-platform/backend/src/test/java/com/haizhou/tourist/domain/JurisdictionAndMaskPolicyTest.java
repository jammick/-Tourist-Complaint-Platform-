package com.haizhou.tourist.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.haizhou.tourist.domain.exception.DomainRuleException;
import com.haizhou.tourist.domain.model.HaizhouDistrict;
import com.haizhou.tourist.domain.policy.JurisdictionPreviewPolicy;
import com.haizhou.tourist.domain.policy.PhoneMaskPolicy;
import org.junit.jupiter.api.Test;

class JurisdictionAndMaskPolicyTest {

  private final JurisdictionPreviewPolicy previewPolicy = new JurisdictionPreviewPolicy();
  private final PhoneMaskPolicy maskPolicy = new PhoneMaskPolicy();

  @Test
  void shouldResolveDepartmentsForAllThreeDistricts() {
    var hz = previewPolicy.resolveDepartment(HaizhouDistrict.HAIZHOU);
    assertThat(hz.departmentName()).contains("海州区");
    assertThat(hz.departmentPhone()).isEqualTo("0518-88012301");

    var ys = previewPolicy.resolveDepartment(HaizhouDistrict.YUNSHAN);
    assertThat(ys.departmentName()).contains("云山区");

    var bh = previewPolicy.resolveDepartment(HaizhouDistrict.BINHU);
    assertThat(bh.departmentName()).contains("滨湖区");

    assertThatThrownBy(() -> HaizhouDistrict.fromLabel("未知区"))
        .isInstanceOf(DomainRuleException.class)
        .extracting("code")
        .isEqualTo("T-4001");
  }

  @Test
  void shouldMaskPhonesCorrectly() {
    assertThat(maskPolicy.mask("13812345678")).isEqualTo("138****5678");
    assertThat(maskPolicy.mask("138-1234-5678")).isEqualTo("138****5678");
    assertThat(maskPolicy.mask("")).isEqualTo("未填写");
    assertThat(maskPolicy.mask(null)).isEqualTo("未填写");
  }
}
