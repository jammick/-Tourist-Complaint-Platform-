package com.haizhou.enterprise.application.service;

import com.haizhou.enterprise.infrastructure.persistence.mapper.DesensitizedCaseMapper;
import com.haizhou.enterprise.interfaces.vo.DashboardOverviewVO;
import org.springframework.stereotype.Service;

@Service
public class DashboardQueryService {

  private final DesensitizedCaseMapper caseMapper;
  private final DashboardOverviewCache overviewCache;

  public DashboardQueryService(
      DesensitizedCaseMapper caseMapper, DashboardOverviewCache overviewCache) {
    this.caseMapper = caseMapper;
    this.overviewCache = overviewCache;
  }

  public DashboardOverviewVO getOverview(String enterpriseName) {
    String scope =
        (enterpriseName == null
                || enterpriseName.isBlank()
                || "ALL".equalsIgnoreCase(enterpriseName.trim()))
            ? "ALL"
            : enterpriseName.trim();
    String fingerprint = caseMapper.selectDashboardFingerprint();
    if (fingerprint == null) {
      fingerprint = "0";
    }
    return overviewCache.getOrCompute(scope, "ALL".equals(scope) ? "" : scope, fingerprint);
  }
}
