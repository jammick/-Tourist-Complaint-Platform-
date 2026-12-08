package com.haizhou.admin.interfaces.advice;

import com.haizhou.admin.domain.exception.DomainRuleException;
import com.haizhou.admin.interfaces.vo.FieldErrorVO;
import com.haizhou.admin.interfaces.vo.Result;
import jakarta.validation.ConstraintViolationException;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.servlet.resource.NoResourceFoundException;

@RestControllerAdvice
public class GlobalExceptionHandler {

  private static final Logger LOG = LoggerFactory.getLogger(GlobalExceptionHandler.class);

  @ExceptionHandler(DomainRuleException.class)
  public ResponseEntity<Result<Void>> handleDomainRule(DomainRuleException ex) {
    return ResponseEntity.status(ex.getHttpStatus())
        .body(Result.error(ex.getCode(), ex.getMessage(), null));
  }

  @ExceptionHandler(BizException.class)
  public ResponseEntity<Result<Void>> handleBiz(BizException ex) {
    return ResponseEntity.status(ex.getHttpStatus())
        .body(Result.error(ex.getCode(), ex.getMessage(), null));
  }

  @ExceptionHandler(MethodArgumentNotValidException.class)
  public ResponseEntity<Result<List<FieldErrorVO>>> handleValidation(
      MethodArgumentNotValidException ex) {
    List<FieldErrorVO> errors =
        ex.getBindingResult().getFieldErrors().stream()
            .map(fe -> new FieldErrorVO(fe.getField(), fe.getDefaultMessage()))
            .toList();
    return ResponseEntity.status(HttpStatus.BAD_REQUEST)
        .body(Result.error("A-4001", "参数校验失败", errors));
  }

  @ExceptionHandler(ConstraintViolationException.class)
  public ResponseEntity<Result<Void>> handleConstraint(ConstraintViolationException ex) {
    return ResponseEntity.status(HttpStatus.BAD_REQUEST)
        .body(Result.error("A-4001", ex.getMessage(), null));
  }

  @ExceptionHandler(OptimisticLockingFailureException.class)
  public ResponseEntity<Result<Void>> handleOptimisticLock(OptimisticLockingFailureException ex) {
    return ResponseEntity.status(HttpStatus.CONFLICT)
        .body(Result.error("A-4091", "他人已更新本案，请刷新后重试", null));
  }

  @ExceptionHandler(AccessDeniedException.class)
  public ResponseEntity<Result<Void>> handleAccessDenied(AccessDeniedException ex) {
    return ResponseEntity.status(HttpStatus.FORBIDDEN)
        .body(Result.error("A-4031", "当前角色无权执行此操作", null));
  }

  @ExceptionHandler(NoResourceFoundException.class)
  public ResponseEntity<Result<Void>> handleNotFound(NoResourceFoundException ex) {
    return ResponseEntity.status(HttpStatus.NOT_FOUND)
        .body(Result.error("A-4041", "请求的接口或资源不存在", null));
  }

  @ExceptionHandler(Exception.class)
  public ResponseEntity<Result<Void>> handleUnexpected(Exception ex) {
    LOG.error("Unhandled exception in admin service", ex);
    return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
        .body(Result.error("S-5000", "系统内部异常，请联系管理员", null));
  }
}
