package com.haizhou.tourist.application.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.haizhou.tourist.domain.port.PhoneCryptoPort;
import com.haizhou.tourist.infrastructure.persistence.entity.CaseEvaluationPO;
import com.haizhou.tourist.infrastructure.persistence.entity.CaseTimelinePO;
import com.haizhou.tourist.infrastructure.persistence.entity.ComplaintCasePO;
import com.haizhou.tourist.infrastructure.persistence.mapper.CaseEvaluationMapper;
import com.haizhou.tourist.infrastructure.persistence.mapper.CaseTimelineMapper;
import com.haizhou.tourist.infrastructure.security.TouristPrincipal;
import com.haizhou.tourist.interfaces.advice.BizException;
import com.haizhou.tourist.interfaces.dto.EvaluationReq;
import com.haizhou.tourist.interfaces.dto.ReviewRequestReq;
import com.haizhou.tourist.interfaces.vo.ComplaintDetailVO;
import java.time.LocalDateTime;
import java.util.UUID;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class EvaluationAppService {

  private final ComplaintAppService complaintAppService;
  private final CaseEvaluationMapper evaluationMapper;
  private final CaseTimelineMapper timelineMapper;
  private final PhoneCryptoPort phoneCryptoPort;

  public EvaluationAppService(
      ComplaintAppService complaintAppService,
      CaseEvaluationMapper evaluationMapper,
      CaseTimelineMapper timelineMapper,
      PhoneCryptoPort phoneCryptoPort) {
    this.complaintAppService = complaintAppService;
    this.evaluationMapper = evaluationMapper;
    this.timelineMapper = timelineMapper;
    this.phoneCryptoPort = phoneCryptoPort;
  }

  @Transactional
  public ComplaintDetailVO submitEvaluation(
      String caseNo, EvaluationReq req, TouristPrincipal principal) {
    ComplaintCasePO po = complaintAppService.findByCaseNoOrThrow(caseNo);
    assertOwner(po, principal);
    if (!"已结案".equals(po.getStatus())) {
      throw new BizException("T-4092", 409, "仅已结案的投诉可提交满意度评价");
    }

    CaseEvaluationPO eval =
        evaluationMapper.selectOne(
            new LambdaQueryWrapper<CaseEvaluationPO>().eq(CaseEvaluationPO::getCaseId, po.getId()));
    if (eval != null && Integer.valueOf(1).equals(eval.getSubmitted())) {
      throw new BizException("T-4091", 409, "您已提交过本次办理的满意度评价");
    }

    boolean isNew = eval == null;
    if (isNew) {
      eval = new CaseEvaluationPO();
      eval.setCaseId(po.getId());
      eval.setReviewRequested(0);
    }
    LocalDateTime now = LocalDateTime.now();
    eval.setSpeedRating(req.speedRating());
    eval.setAttitudeRating(req.attitudeRating());
    eval.setResultRating(req.resultRating());
    eval.setComment(req.comment() == null ? "" : req.comment().trim());
    eval.setSubmitted(1);
    eval.setSubmittedAt(now);

    if (isNew) {
      evaluationMapper.insert(eval);
    } else if (evaluationMapper.updateById(eval) == 0) {
      throw new OptimisticLockingFailureException("评价记录版本冲突");
    }

    appendTouristTimeline(
        po.getId(),
        po.getComplainantName() + "（" + principal.phoneMasked() + "）",
        "游客提交满意度评价",
        "办理速度 "
            + req.speedRating()
            + " 星 / 服务态度 "
            + req.attitudeRating()
            + " 星 / 处理结果 "
            + req.resultRating()
            + " 星。",
        now);

    return complaintAppService.getComplaintDetail(caseNo);
  }

  @Transactional
  public ComplaintDetailVO submitReviewRequest(
      String caseNo, ReviewRequestReq req, TouristPrincipal principal) {
    ComplaintCasePO po = complaintAppService.findByCaseNoOrThrow(caseNo);
    assertOwner(po, principal);
    if (!"已结案".equals(po.getStatus())) {
      throw new BizException("T-4092", 409, "仅已结案的投诉可申请办理结果复核");
    }

    CaseEvaluationPO eval =
        evaluationMapper.selectOne(
            new LambdaQueryWrapper<CaseEvaluationPO>().eq(CaseEvaluationPO::getCaseId, po.getId()));
    if (eval != null && Integer.valueOf(1).equals(eval.getReviewRequested())) {
      throw new BizException("T-4091", 409, "本案已提交复核申请，请等待上级部门核查");
    }

    boolean isNew = eval == null;
    if (isNew) {
      eval = new CaseEvaluationPO();
      eval.setCaseId(po.getId());
      eval.setSpeedRating(0);
      eval.setAttitudeRating(0);
      eval.setResultRating(0);
      eval.setComment("");
      eval.setSubmitted(0);
    }
    LocalDateTime now = LocalDateTime.now();
    eval.setReviewRequested(1);
    eval.setReviewReason(req.reviewReason().trim());
    eval.setReviewRequestedAt(now);

    if (isNew) {
      evaluationMapper.insert(eval);
    } else if (evaluationMapper.updateById(eval) == 0) {
      throw new OptimisticLockingFailureException("复核记录版本冲突");
    }

    appendTouristTimeline(
        po.getId(),
        po.getComplainantName() + "（" + principal.phoneMasked() + "）",
        "游客申请结案复核",
        "复核理由：" + req.reviewReason().trim(),
        now);

    return complaintAppService.getComplaintDetail(caseNo);
  }

  private void assertOwner(ComplaintCasePO po, TouristPrincipal principal) {
    if (principal == null
        || principal.phone() == null
        || !phoneCryptoPort.hash(principal.phone()).equals(po.getComplainantPhoneHash())) {
      throw new BizException("T-4031", 403, "仅投诉人本人可执行评价或复核操作");
    }
  }

  private void appendTouristTimeline(
      Long caseId, String actor, String action, String detail, LocalDateTime now) {
    CaseTimelinePO tl = new CaseTimelinePO();
    tl.setTimelineUid("tl-" + UUID.randomUUID().toString().replace("-", "").substring(0, 10));
    tl.setCaseId(caseId);
    tl.setEventTime(now);
    tl.setActor(actor);
    tl.setActorRole("游客");
    tl.setActorType("tourist");
    tl.setAction(action);
    tl.setDetail(detail);
    tl.setVisibility("PUBLIC");
    tl.setIsSystem(0);
    timelineMapper.insert(tl);
  }
}
