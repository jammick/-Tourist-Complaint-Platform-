package com.haizhou.admin.application.scheduler;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.haizhou.admin.application.event.CaseOverdueEvent;
import com.haizhou.admin.domain.model.CaseStatus;
import com.haizhou.admin.domain.model.UrgencyLevel;
import com.haizhou.admin.domain.sla.CaseSlaEngine;
import com.haizhou.admin.domain.sla.SlaEvaluation;
import com.haizhou.admin.infrastructure.persistence.entity.ComplaintCasePO;
import com.haizhou.admin.infrastructure.persistence.mapper.ComplaintCaseMapper;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class SlaUrgencyScanJob {

  private final ComplaintCaseMapper caseMapper;
  private final CaseSlaEngine slaEngine;
  private final ApplicationEventPublisher eventPublisher;

  public SlaUrgencyScanJob(
      ComplaintCaseMapper caseMapper,
      CaseSlaEngine slaEngine,
      ApplicationEventPublisher eventPublisher) {
    this.caseMapper = caseMapper;
    this.slaEngine = slaEngine;
    this.eventPublisher = eventPublisher;
  }

  @Scheduled(fixedDelay = 300000L, initialDelay = 60000L)
  @Transactional
  public void refreshActiveSlaUrgency() {
    List<ComplaintCasePO> activeCases =
        caseMapper.selectList(
            new LambdaQueryWrapper<ComplaintCasePO>()
                .notIn(ComplaintCasePO::getStatus, List.of("已结案", "已移送")));
    LocalDateTime now = LocalDateTime.now();
    for (ComplaintCasePO po : activeCases) {
      if (po.getDeadlineDueAt() == null) {
        continue;
      }
      SlaEvaluation eval =
          slaEngine.evaluate(
              CaseStatus.fromLabel(po.getStatus()),
              po.getCategory(),
              po.getDeadlineDueAt(),
              Integer.valueOf(1).equals(po.getClockPaused()),
              po.getClockPausedAt(),
              now);
      boolean changed =
          !eval.urgency().getCode().equals(po.getUrgency())
              || !Integer.valueOf(eval.remainingHours()).equals(po.getRemainingHours());
      if (changed) {
        po.setUrgency(eval.urgency().getCode());
        po.setRemainingHours(eval.remainingHours());
        po.setTimeText(eval.timeText());
        caseMapper.updateById(po);
        if (eval.urgency() == UrgencyLevel.OVERDUE) {
          eventPublisher.publishEvent(
              new CaseOverdueEvent(po.getCaseNo(), po.getDistrict(), eval.remainingHours()));
        }
      }
    }
  }
}
