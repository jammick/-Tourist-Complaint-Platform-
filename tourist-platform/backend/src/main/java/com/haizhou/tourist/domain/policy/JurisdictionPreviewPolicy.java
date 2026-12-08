package com.haizhou.tourist.domain.policy;

import com.haizhou.tourist.domain.model.HaizhouDistrict;

public class JurisdictionPreviewPolicy {

  public DepartmentPreview resolveDepartment(HaizhouDistrict district) {
    return new DepartmentPreview(
        district.getLabel(),
        district.getDepartmentName(),
        district.getDepartmentReason(),
        district.getDepartmentPhone());
  }

  public record DepartmentPreview(
      String district, String departmentName, String departmentReason, String departmentPhone) {}
}
