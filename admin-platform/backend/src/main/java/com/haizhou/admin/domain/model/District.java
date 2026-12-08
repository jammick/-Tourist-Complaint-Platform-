package com.haizhou.admin.domain.model;

import com.haizhou.admin.domain.exception.DomainRuleException;
import java.util.Arrays;

public enum District {
  HAIZHOU("海州区", "海州区文化和旅游局旅游投诉受理中心", "0518-88012301"),
  YUNSHAN("云山区", "云山区文化体育和旅游局投诉处理科", "0518-88022301"),
  BINHU("滨湖区", "滨湖区文化和旅游局旅游质监所", "0518-88032301");

  private final String label;
  private final String departmentName;
  private final String departmentPhone;

  District(String label, String departmentName, String departmentPhone) {
    this.label = label;
    this.departmentName = departmentName;
    this.departmentPhone = departmentPhone;
  }

  public String getLabel() {
    return label;
  }

  public String getDepartmentName() {
    return departmentName;
  }

  public String getDepartmentPhone() {
    return departmentPhone;
  }

  public static District fromLabel(String label) {
    if (label == null || label.isBlank()) {
      throw new DomainRuleException("A-4001", 400, "管辖区县不能为空");
    }
    return Arrays.stream(values())
        .filter(item -> item.label.equals(label.trim()))
        .findFirst()
        .orElseThrow(() -> new DomainRuleException("A-4001", 400, "未知的管辖区县: " + label));
  }
}
