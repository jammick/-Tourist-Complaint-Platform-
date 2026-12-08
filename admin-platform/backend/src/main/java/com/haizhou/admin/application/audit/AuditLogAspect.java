package com.haizhou.admin.application.audit;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.haizhou.admin.infrastructure.persistence.entity.AuditLogPO;
import com.haizhou.admin.infrastructure.persistence.entity.ComplaintCasePO;
import com.haizhou.admin.infrastructure.persistence.mapper.AuditLogMapper;
import com.haizhou.admin.infrastructure.persistence.mapper.ComplaintCaseMapper;
import com.haizhou.admin.infrastructure.security.AdminPrincipal;
import com.haizhou.admin.interfaces.vo.CaseDetailVO;
import com.haizhou.admin.interfaces.vo.RevealPhoneVO;
import jakarta.servlet.http.HttpServletRequest;
import org.aspectj.lang.JoinPoint;
import org.aspectj.lang.annotation.AfterReturning;
import org.aspectj.lang.annotation.Aspect;
import org.slf4j.MDC;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

@Aspect
@Component
public class AuditLogAspect {

  private final AuditLogMapper auditLogMapper;
  private final ComplaintCaseMapper caseMapper;

  public AuditLogAspect(AuditLogMapper auditLogMapper, ComplaintCaseMapper caseMapper) {
    this.auditLogMapper = auditLogMapper;
    this.caseMapper = caseMapper;
  }

  @AfterReturning(pointcut = "@annotation(auditLog)", returning = "result")
  public void recordAudit(JoinPoint joinPoint, AuditLog auditLog, Object result) {
    AdminPrincipal principal = currentPrincipal();
    String targetId = resolveTargetId(joinPoint.getArgs());
    CaseRef caseRef = resolveCaseRef(targetId, result);
    AuditLogPO po = new AuditLogPO();
    po.setCaseId(caseRef.caseId());
    po.setCaseNo(caseRef.caseNo());
    po.setOperatorName(principal.operatorName());
    po.setOperatorRole(principal.role().getLabel());
    po.setActionType(auditLog.actionType());
    po.setTargetType(auditLog.targetType());
    po.setTargetId(caseRef.caseNo() != null ? caseRef.caseNo() : targetId);
    po.setDetail(
        auditLog.detail().isBlank()
            ? auditLog.actionType() + " [" + po.getTargetId() + "]"
            : auditLog.detail());
    po.setClientIp(resolveClientIp());
    String traceId = MDC.get("traceId");
    po.setTraceId(traceId == null ? "" : traceId);
    auditLogMapper.insert(po);
  }

  private CaseRef resolveCaseRef(String targetId, Object result) {
    String caseNo = null;
    if (result instanceof CaseDetailVO detail) {
      caseNo = detail.caseNo();
    } else if (result instanceof RevealPhoneVO reveal) {
      caseNo = reveal.caseNo();
    } else if (targetId != null && targetId.startsWith("HZ-")) {
      caseNo = targetId;
    }

    ComplaintCasePO found = null;
    if (caseNo != null) {
      found =
          caseMapper.selectOne(
              new LambdaQueryWrapper<ComplaintCasePO>()
                  .select(ComplaintCasePO::getId, ComplaintCasePO::getCaseNo)
                  .eq(ComplaintCasePO::getCaseNo, caseNo));
    } else if (targetId != null
        && !targetId.isBlank()
        && targetId.chars().allMatch(Character::isDigit)) {
      found = caseMapper.selectById(Long.parseLong(targetId));
    }
    if (found != null) {
      return new CaseRef(found.getId(), found.getCaseNo());
    }
    return new CaseRef(null, caseNo);
  }

  private record CaseRef(Long caseId, String caseNo) {}

  private AdminPrincipal currentPrincipal() {
    Authentication auth = SecurityContextHolder.getContext().getAuthentication();
    if (auth != null && auth.getPrincipal() instanceof AdminPrincipal principal) {
      return principal;
    }
    return new AdminPrincipal("系统", com.haizhou.admin.domain.model.UserRole.ADMIN);
  }

  private String resolveTargetId(Object[] args) {
    if (args != null && args.length > 0 && args[0] != null) {
      return String.valueOf(args[0]);
    }
    return "UNKNOWN";
  }

  private String resolveClientIp() {
    if (RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes attrs) {
      HttpServletRequest req = attrs.getRequest();
      String forwarded = req.getHeader("X-Forwarded-For");
      if (forwarded != null && !forwarded.isBlank()) {
        return forwarded.split(",")[0].trim();
      }
      return req.getRemoteAddr();
    }
    return "127.0.0.1";
  }
}
