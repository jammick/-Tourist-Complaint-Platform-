package com.haizhou.enterprise.application.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.haizhou.enterprise.domain.model.CaseStatus;
import com.haizhou.enterprise.infrastructure.persistence.entity.CaseEvidencePO;
import com.haizhou.enterprise.infrastructure.persistence.entity.CaseTimelinePO;
import com.haizhou.enterprise.infrastructure.persistence.entity.DesensitizedCasePO;
import com.haizhou.enterprise.infrastructure.persistence.entity.EnterpriseResponsePO;
import com.haizhou.enterprise.infrastructure.persistence.entity.MediationAgreementPO;
import com.haizhou.enterprise.infrastructure.persistence.mapper.CaseEvidenceMapper;
import com.haizhou.enterprise.infrastructure.persistence.mapper.CaseTimelineMapper;
import com.haizhou.enterprise.infrastructure.persistence.mapper.DesensitizedCaseMapper;
import com.haizhou.enterprise.infrastructure.persistence.mapper.EnterpriseResponseMapper;
import com.haizhou.enterprise.infrastructure.persistence.mapper.MediationAgreementMapper;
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
  private final MediationAgreementMapper agreementMapper;
  private final EnterpriseCaseAssembler assembler;

  public EnterpriseInboxService(
      DesensitizedCaseMapper caseMapper,
      CaseEvidenceMapper evidenceMapper,
      CaseTimelineMapper timelineMapper,
      EnterpriseResponseMapper responseMapper,
      MediationAgreementMapper agreementMapper,
      EnterpriseCaseAssembler assembler) {
    this.caseMapper = caseMapper;
    this.evidenceMapper = evidenceMapper;
    this.timelineMapper = timelineMapper;
    this.responseMapper = responseMapper;
    this.agreementMapper = agreementMapper;
    this.assembler = assembler;
  }

  public EnterpriseInboxVO listInbox(
      String nav,
      String status,
      String enterpriseName,
      String query,
      long page,
      long size,
      EnterprisePrincipal principal) {
    List<DesensitizedCasePO> all = caseMapper.selectInboxDesensitized();
    if (principal != null && principal.scopedCaseNo() != null) {
      all = all.stream().filter(c -> principal.scopedCaseNo().equals(c.getCaseNo())).toList();
    }

    List<String> merchants =
        all.stream().map(DesensitizedCasePO::getRespondentName).distinct().sorted().toList();

    List<DesensitizedCasePO> merchantScoped =
        (enterpriseName != null
                && !enterpriseName.isBlank()
                && !"ALL".equalsIgnoreCase(enterpriseName.trim()))
            ? all.stream().filter(c -> enterpriseName.trim().equals(c.getRespondentName())).toList()
            : all;

    long totalAll = merchantScoped.size();
    long pendingCount =
        merchantScoped.stream()
            .filter(c -> CaseStatus.PENDING.getLabel().equals(c.getStatus()))
            .count();
    long negotiatingCount =
        merchantScoped.stream()
            .filter(c -> CaseStatus.NEGOTIATING.getLabel().equals(c.getStatus()))
            .count();
    long closedCount =
        merchantScoped.stream()
            .filter(
                c ->
                    CaseStatus.SETTLED.getLabel().equals(c.getStatus())
                        || CaseStatus.UNSETTLED.getLabel().equals(c.getStatus()))
            .count();

    List<DesensitizedCasePO> filtered =
        merchantScoped.stream()
            .filter(
                c -> {
                  String currentStatus = c.getStatus();
                  if ("pending".equalsIgnoreCase(nav)
                      && !CaseStatus.PENDING.getLabel().equals(currentStatus)) {
                    return false;
                  }
                  if ("negotiating".equalsIgnoreCase(nav)
                      && !CaseStatus.NEGOTIATING.getLabel().equals(currentStatus)) {
                    return false;
                  }
                  if ("closed".equalsIgnoreCase(nav)
                      && !CaseStatus.SETTLED.getLabel().equals(currentStatus)
                      && !CaseStatus.UNSETTLED.getLabel().equals(currentStatus)) {
                    return false;
                  }
                  if ("submitted".equalsIgnoreCase(nav)
                      && !Integer.valueOf(1).equals(c.getEnterpriseResponded())) {
                    return false;
                  }
                  if (status != null
                      && !status.isBlank()
                      && !"全部".equals(status.trim())
                      && !"all".equalsIgnoreCase(status.trim())
                      && !status.trim().equals(currentStatus)) {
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
        new Counts(totalAll, pendingCount, negotiatingCount, closedCount),
        merchants);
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
      throw new BizException("E-4041", 404, "该工单尚未生成正式协商回执");
    }
    return assembler.toReceiptVO(resp);
  }

  public List<DesensitizedCasePO> listAllDesensitized() {
    return caseMapper.selectInboxDesensitized();
  }

  public DesensitizedCasePO findByTokenAndVerifyScope(String token, EnterprisePrincipal principal) {
    DesensitizedCasePO po = caseMapper.selectByTokenDesensitized(token);
    if (po == null) {
      throw new BizException("E-4041", 404, "未找到对应的客诉协商工单");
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
                .orderByAsc(CaseTimelinePO::getEventTime, CaseTimelinePO::getId));
    EnterpriseResponsePO response =
        responseMapper.selectOne(
            new LambdaQueryWrapper<EnterpriseResponsePO>()
                .eq(EnterpriseResponsePO::getCaseId, po.getId()));
    MediationAgreementPO agreement =
        agreementMapper.selectOne(
            new LambdaQueryWrapper<MediationAgreementPO>()
                .eq(MediationAgreementPO::getCaseId, po.getId()));
    return assembler.toEnterpriseCaseVO(po, evidences, timeline, response, agreement);
  }
}
