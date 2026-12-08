package com.haizhou.tourist.domain.model;

import com.haizhou.tourist.domain.exception.DomainRuleException;
import java.util.Arrays;

public enum HaizhouDistrict {
  HAIZHOU("海州区", "海州区文化和旅游局旅游投诉受理中心", "事发地点与涉及商家位于海州区，由海州区文化和旅游局负责受理与调解，无需您重复跑腿。", "0518-88012301"),
  YUNSHAN("云山区", "云山区文化体育和旅游局投诉处理科", "涉及云山区景区及周边服务，按“就近属地处理”原则由云山区文旅部门统一跟进。", "0518-88022301"),
  BINHU("滨湖区", "滨湖区文化和旅游局旅游质监所", "事发地在滨湖区旅游度假片区，由滨湖区旅游质监所负责核查并组织双方协商。", "0518-88032301");

  private final String label;
  private final String departmentName;
  private final String departmentReason;
  private final String departmentPhone;

  HaizhouDistrict(
      String label, String departmentName, String departmentReason, String departmentPhone) {
    this.label = label;
    this.departmentName = departmentName;
    this.departmentReason = departmentReason;
    this.departmentPhone = departmentPhone;
  }

  public String getLabel() {
    return label;
  }

  public String getDepartmentName() {
    return departmentName;
  }

  public String getDepartmentReason() {
    return departmentReason;
  }

  public String getDepartmentPhone() {
    return departmentPhone;
  }

  public static HaizhouDistrict fromLabel(String label) {
    if (label == null || label.isBlank()) {
      throw new DomainRuleException("T-4001", 400, "事发区县不能为空");
    }
    return Arrays.stream(values())
        .filter(item -> item.label.equals(label.trim()))
        .findFirst()
        .orElseThrow(() -> new DomainRuleException("T-4001", 400, "未知的区县: " + label));
  }
}
