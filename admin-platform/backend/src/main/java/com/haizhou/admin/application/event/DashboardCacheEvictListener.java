package com.haizhou.admin.application.event;

import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
public class DashboardCacheEvictListener {

  private final CacheManager cacheManager;

  public DashboardCacheEvictListener(CacheManager cacheManager) {
    this.cacheManager = cacheManager;
  }

  @TransactionalEventListener(
      phase = TransactionPhase.AFTER_COMMIT,
      classes = {CaseAcceptedEvent.class, CaseTransitionedEvent.class},
      fallbackExecution = true)
  public void evictDashboardCache() {
    Cache cache = cacheManager.getCache("dashboardOverview");
    if (cache != null) {
      cache.clear();
    }
  }
}
