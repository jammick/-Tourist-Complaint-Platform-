package com.haizhou.enterprise.interfaces.vo;

import java.util.List;

public record EnterpriseInboxVO(
    PageResult<EnterpriseCaseVO> page, Counts counts, List<String> merchants) {

  public record Counts(long all, long pending, long negotiating, long closed) {}
}
