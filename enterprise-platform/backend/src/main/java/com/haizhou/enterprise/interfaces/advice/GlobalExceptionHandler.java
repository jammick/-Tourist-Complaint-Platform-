package com.haizhou.enterprise.interfaces.advice;

import com.haizhou.enterprise.domain.exception.DomainRuleException;
import com.haizhou.enterprise.interfaces.vo.FieldErrorVO;
import com.haizhou.enterprise.interfaces.vo.Result;
import jakarta.validation.ConstraintViolationException;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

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
        .body(Result.error("E-4001", "参数校验失败", errors));
  }

  @ExceptionHandler(ConstraintViolationException.class)
  public ResponseEntity<Result<Void>> handleConstraint(ConstraintViolationException ex) {
    return ResponseEntity.status(HttpStatus.BAD_REQUEST)
        .body(Result.error("E-4001", ex.getMessage(), null));
  }

  @ExceptionHandler(MaxUploadSizeExceededException.class)
  public ResponseEntity<Result<Void>> handleMaxSize(MaxUploadSizeExceededException ex) {
    return ResponseEntity.status(HttpStatus.BAD_REQUEST)
        .body(Result.error("E-4003", "附件大小不能超过 10MB", null));
  }

  @ExceptionHandler(OptimisticLockingFailureException.class)
  public ResponseEntity<Result<Void>> handleOptimisticLock(OptimisticLockingFailureException ex) {
    return ResponseEntity.status(HttpStatus.CONFLICT)
        .body(Result.error("E-4092", "并发版本冲突，请刷新工单后重试", null));
  }

  @ExceptionHandler(Exception.class)
  public ResponseEntity<Result<Void>> handleUnexpected(Exception ex) {
    LOG.error("Unhandled exception in enterprise service", ex);
    return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
        .body(Result.error("S-5000", "系统内部异常，请稍后再试", null));
  }
}
