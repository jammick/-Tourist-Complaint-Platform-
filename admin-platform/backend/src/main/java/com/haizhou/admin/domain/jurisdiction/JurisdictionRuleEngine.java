package com.haizhou.admin.domain.jurisdiction;

import com.haizhou.admin.domain.model.District;
import java.util.List;
import java.util.Map;

public class JurisdictionRuleEngine {

  private static final Map<District, List<String>> DEFAULT_ASSIGNEES =
      Map.of(
          District.HAIZHOU, List.of("陈明（海州区文旅局）", "赵静（海州区文旅局）"),
          District.YUNSHAN, List.of("刘强（云山区文旅局）", "宋杰（云山区文旅局）"),
          District.BINHU, List.of("周敏（滨湖区文旅局）", "许磊（滨湖区文旅局）"));

  public District suggestDistrict(String text, District fallback) {
    if (text != null) {
      if (text.contains("云山")) {
        return District.YUNSHAN;
      }
      if (text.contains("滨湖")) {
        return District.BINHU;
      }
      if (text.contains("海州")) {
        return District.HAIZHOU;
      }
    }
    return fallback != null ? fallback : District.HAIZHOU;
  }

  public String defaultAssignee(District district) {
    return DEFAULT_ASSIGNEES.getOrDefault(district, List.of("陈明（海州区文旅局）")).getFirst();
  }

  public String resolveDepartmentName(District district) {
    return district.getDepartmentName();
  }

  public String resolveDepartmentPhone(District district) {
    return district.getDepartmentPhone();
  }
}
