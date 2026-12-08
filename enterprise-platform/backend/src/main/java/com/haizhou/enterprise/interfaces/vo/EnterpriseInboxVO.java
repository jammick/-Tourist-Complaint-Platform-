package com.haizhou.enterprise.interfaces.vo;

public record EnterpriseInboxVO(PageResult<EnterpriseCaseVO> page, Counts counts) {

  public record Counts(long all, long pending, long submitted) {}
}
