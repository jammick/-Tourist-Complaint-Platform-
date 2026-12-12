package com.haizhou.enterprise.application.scheduler;

import com.haizhou.enterprise.domain.model.CaseStatus;
import com.haizhou.enterprise.domain.policy.EnterpriseSlaEngine;
import com.haizhou.enterprise.infrastructure.persistence.entity.DesensitizedCasePO;
import com.haizhou.enterprise.infrastructure.persistence.mapper.DesensitizedCaseMapper;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class SlaUrgencyScanJob {

  private final DesensitizedCaseMapper caseMapper;
  private final EnterpriseSlaEngine slaEngine;

  public SlaUrgencyScanJob(DesensitizedCaseMapper caseMapper, EnterpriseSlaEngine slaEngine) {
    this.caseMapper = caseMapper;
    this.slaEngine = slaEngine;
  }

  @Scheduled(fixedDelayString = "${haizhou.sla.scan-interval-ms:300000}")
  public void refreshActiveUrgencies() {
    List<DesensitizedCasePO> all = caseMapper.selectInboxDesensitized();
    LocalDateTime now = LocalDateTime.now();
    for (DesensitizedCasePO po : all) {
      CaseStatus status = CaseStatus.fromLabel(po.getStatus());
      if (status.isTerminal()) {
        continue;
      }
      var eval = slaEngine.evaluate(status, po.getDeadlineDueAt(), now);
      if (!eval.urgency().equals(po.getUrgency())
          || !eval.timeText().equals(po.getTimeText())
          || !Integer.valueOf(eval.remainingHours()).equals(po.getRemainingHours())) {
        po.setUrgency(eval.urgency());
        po.setTimeText(eval.timeText());
        po.setRemainingHours(eval.remainingHours());
        caseMapper.updateById(po);
      }
    }
  }
}
