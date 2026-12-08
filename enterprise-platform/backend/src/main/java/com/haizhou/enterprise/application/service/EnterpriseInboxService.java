package com.haizhou.enterprise.application.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.haizhou.enterprise.infrastructure.persistence.entity.CaseEvidencePO;
import com.haizhou.enterprise.infrastructure.persistence.entity.CaseTimelinePO;
import com.haizhou.enterprise.infrastructure.persistence.entity.DesensitizedCasePO;
import com.haizhou.enterprise.infrastructure.persistence.entity.EnterpriseResponsePO;
import com.haizhou.enterprise.infrastructure.persistence.mapper.CaseEvidenceMapper;
import com.haizhou.enterprise.infrastructure.persistence.mapper.CaseTimelineMapper;
import com.haizhou.enterprise.infrastructure.persistence.mapper.DesensitizedCaseMapper;
import com.haizhou.enterprise.infrastructure.persistence.mapper.EnterpriseResponseMapper;
import com.haizhou.enterprise.infrastructure.security.EnterprisePrincipal;
import com.haizhou.enterprise.interfaces.advice.BizException;
import com.haizhou.enterprise.interfaces.assembler.EnterpriseCaseAssembler;
import com.haizhou.enterprise.interfaces.vo.EnterpriseCaseVO;
import com.haizhou.enterprise.interfaces.vo.EnterpriseInboxVO;
import com.haizhou.enterprise.interfaces.vo.EnterpriseInboxVO.Counts;
import com.haizhou.enterprise.interfaces.vo.PageResult;
import com.haizhou.enterprise.interfaces.vo.ResponseReceiptVO;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
public class EnterpriseInboxService {

  private final DesensitizedCaseMapper caseMapper;
  private final CaseEvidenceMapper evidenceMapper;
  private final CaseTimelineMapper timelineMapper;
  private final EnterpriseResponseMapper responseMapper;
  private final EnterpriseCaseAssembler assembler;

  public EnterpriseInboxService(
      DesensitizedCaseMapper caseMapper,
      CaseEvidenceMapper evidenceMapper,
      CaseTimelineMapper timelineMapper,
      EnterpriseResponseMapper responseMapper,
      EnterpriseCaseAssembler assembler) {
    this.caseMapper = caseMapper;
    this.evidenceMapper = evidenceMapper;
    this.timelineMapper = timelineMapper;
    this.responseMapper = responseMapper;
    this.assembler = assembler;
  }

  public EnterpriseInboxVO listInbox(
      String nav,
      String status,
      String query,
      long page,
      long size,
      EnterprisePrincipal principal) {
    List<DesensitizedCasePO> all = caseMapper.selectInboxDesensitized();
    if (principal != null && !principal.demoMode() && principal.scopedCaseNo() != null) {
      all = all.stream().filter(c -> principal.scopedCaseNo().equals(c.getCaseNo())).toList();
    }

    long totalAll = all.size();
    long submittedCount =
        all.stream()
            .filter(c -> c.getEnterpriseResponded() != null && c.getEnterpriseResponded() == 1)
            .count();
    long pendingCount = totalAll - submittedCount;

    List<DesensitizedCasePO> filtered =
        all.stream()
            .filter(
                c -> {
                  boolean responded =
                      c.getEnterpriseResponded() != null && c.getEnterpriseResponded() == 1;
                  if ("pending".equalsIgnoreCase(nav) && responded) {
                    return false;
                  }
                  if ("submitted".equalsIgnoreCase(nav) && !responded) {
                    return false;
                  }
                  if (status != null
                      && !status.isBlank()
                      && !"全部".equals(status.trim())
                      && !status.trim().equals(c.getStatus())) {
                    return false;
                  }
                  if (query != null && !query.isBlank()) {
                    String kw = query.trim().toLowerCase();
                    String haystack =
                        (c.getCaseNo()
                                + " "
                                + c.getTitle()
                                + " "
                                + c.getRespondentName()
                                + " "
                                + c.getCategory())
                            .toLowerCase();
                    return haystack.contains(kw);
                  }
                  return true;
                })
            .toList();

    long safePage = Math.max(1, page);
    long safeSize = Math.min(50, Math.max(1, size));
    int fromIndex = (int) Math.min(filtered.size(), (safePage - 1) * safeSize);
    int toIndex = (int) Math.min(filtered.size(), fromIndex + safeSize);
    List<EnterpriseCaseVO> records =
        filtered.subList(fromIndex, toIndex).stream().map(this::buildCaseVO).toList();

    return new EnterpriseInboxVO(
        new PageResult<>(records, filtered.size(), safePage, safeSize),
        new Counts(totalAll, pendingCount, submittedCount));
  }

  public EnterpriseCaseVO getCaseByToken(String token, EnterprisePrincipal principal) {
    DesensitizedCasePO po = findByTokenAndVerifyScope(token, principal);
    return buildCaseVO(po);
  }

  public ResponseReceiptVO getReceiptByToken(String token, EnterprisePrincipal principal) {
    DesensitizedCasePO po = findByTokenAndVerifyScope(token, principal);
    EnterpriseResponsePO resp =
        responseMapper.selectOne(
            new LambdaQueryWrapper<EnterpriseResponsePO>()
                .eq(EnterpriseResponsePO::getCaseId, po.getId()));
    if (resp == null) {
      throw new BizException("E-4041", 404, "该工单尚未生成正式答辩回执");
    }
    return assembler.toReceiptVO(resp);
  }

  DesensitizedCasePO findByTokenAndVerifyScope(String token, EnterprisePrincipal principal) {
    DesensitizedCasePO po = caseMapper.selectByTokenDesensitized(token);
    if (po == null) {
      throw new BizException("E-4041", 404, "未找到对应的涉诉协查工单");
    }
    if (principal != null
        && principal.scopedCaseNo() != null
        && !principal.scopedCaseNo().equals(po.getCaseNo())) {
      throw new BizException("E-4031", 403, "令牌与目标工单不匹配");
    }
    return po;
  }

  private EnterpriseCaseVO buildCaseVO(DesensitizedCasePO po) {
    List<CaseEvidencePO> evidences =
        evidenceMapper.selectList(
            new LambdaQueryWrapper<CaseEvidencePO>()
                .eq(CaseEvidencePO::getCaseId, po.getId())
                .orderByAsc(CaseEvidencePO::getId));
    List<CaseTimelinePO> timeline =
        timelineMapper.selectList(
            new LambdaQueryWrapper<CaseTimelinePO>()
                .eq(CaseTimelinePO::getCaseId, po.getId())
                .in(CaseTimelinePO::getVisibility, List.of("PUBLIC", "ENTERPRISE"))
                .orderByAsc(CaseTimelinePO::getEventTime)
                .orderByAsc(CaseTimelinePO::getId));
    EnterpriseResponsePO resp =
        responseMapper.selectOne(
            new LambdaQueryWrapper<EnterpriseResponsePO>()
                .eq(EnterpriseResponsePO::getCaseId, po.getId()));
    return assembler.toEnterpriseCaseVO(po, evidences, timeline, resp);
  }
}
