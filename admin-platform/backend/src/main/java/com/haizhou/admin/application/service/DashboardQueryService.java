package com.haizhou.admin.application.service;

import com.haizhou.admin.infrastructure.persistence.mapper.ComplaintCaseMapper;
import com.haizhou.admin.interfaces.vo.DashboardOverviewVO;
import org.springframework.stereotype.Service;

@Service
public class DashboardQueryService {

  private final ComplaintCaseMapper caseMapper;
  private final DashboardOverviewCache overviewCache;

  public DashboardQueryService(
      ComplaintCaseMapper caseMapper, DashboardOverviewCache overviewCache) {
    this.caseMapper = caseMapper;
    this.overviewCache = overviewCache;
  }

  public DashboardOverviewVO getOverview(String district) {
    String scope = (district == null || district.isBlank()) ? "ALL" : district.trim();
    String fingerprint = caseMapper.selectDashboardFingerprint();
    if (fingerprint == null) {
      fingerprint = "0";
    }
    return overviewCache.getOrCompute(scope, district == null ? "" : district.trim(), fingerprint);
  }
}
