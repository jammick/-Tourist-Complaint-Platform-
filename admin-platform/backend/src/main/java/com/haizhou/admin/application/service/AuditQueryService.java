package com.haizhou.admin.application.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.haizhou.admin.infrastructure.persistence.entity.AuditLogPO;
import com.haizhou.admin.infrastructure.persistence.mapper.AuditLogMapper;
import com.haizhou.admin.interfaces.assembler.CaseAssembler;
import com.haizhou.admin.interfaces.vo.AuditLogVO;
import com.haizhou.admin.interfaces.vo.PageResult;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
public class AuditQueryService {

  private final AuditLogMapper auditLogMapper;
  private final CaseAssembler caseAssembler;

  public AuditQueryService(AuditLogMapper auditLogMapper, CaseAssembler caseAssembler) {
    this.auditLogMapper = auditLogMapper;
    this.caseAssembler = caseAssembler;
  }

  public PageResult<AuditLogVO> listAuditLogs(
      String caseNo, String actionType, long page, long size) {
    LambdaQueryWrapper<AuditLogPO> wrapper = new LambdaQueryWrapper<>();
    if (caseNo != null && !caseNo.isBlank()) {
      wrapper.eq(AuditLogPO::getCaseNo, caseNo.trim());
    }
    if (actionType != null && !actionType.isBlank()) {
      wrapper.eq(AuditLogPO::getActionType, actionType.trim());
    }
    wrapper.orderByDesc(AuditLogPO::getCreatedAt).orderByDesc(AuditLogPO::getId);
    Page<AuditLogPO> mpPage = new Page<>(Math.max(1, page), Math.min(100, Math.max(1, size)));
    Page<AuditLogPO> result = auditLogMapper.selectPage(mpPage, wrapper);
    List<AuditLogVO> items = result.getRecords().stream().map(caseAssembler::toAuditLogVO).toList();
    return new PageResult<>(items, result.getTotal(), result.getCurrent(), result.getSize());
  }
}
