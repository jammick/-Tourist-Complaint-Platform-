package com.haizhou.enterprise.domain.policy;

import com.haizhou.enterprise.domain.exception.DomainRuleException;
import com.haizhou.enterprise.domain.model.SettlementPlan;
import java.math.BigDecimal;
import java.math.RoundingMode;

public class ResponseValidationPolicy {

  private static final int MIN_STATEMENT_LEN = 15;
  private static final int MAX_STATEMENT_LEN = 500;

  public ValidatedResponse validateAndNormalize(
      String statement,
      String settlementPlanCode,
      BigDecimal requestedAmount,
      BigDecimal claimAmount,
      Boolean confirmedTruthful) {
    String trimmedStatement = statement == null ? "" : statement.trim();
    if (trimmedStatement.length() < MIN_STATEMENT_LEN
        || trimmedStatement.length() > MAX_STATEMENT_LEN) {
      throw new DomainRuleException("E-4001", 400, "答辩说明长度需在 15 至 500 字之间");
    }
    if (!Boolean.TRUE.equals(confirmedTruthful)) {
      throw new DomainRuleException("E-4001", 400, "请勾选书面答辩真实性声明");
    }

    SettlementPlan plan = SettlementPlan.fromCode(settlementPlanCode);
    BigDecimal normalizedClaim =
        claimAmount == null ? BigDecimal.ZERO : claimAmount.setScale(2, RoundingMode.HALF_UP);
    BigDecimal finalAmount;
    switch (plan) {
      case FULL_REFUND -> finalAmount = normalizedClaim;
      case PARTIAL_REFUND -> {
        if (requestedAmount == null
            || requestedAmount.compareTo(BigDecimal.ZERO) <= 0
            || (normalizedClaim.compareTo(BigDecimal.ZERO) > 0
                && requestedAmount.compareTo(normalizedClaim) > 0)) {
          throw new DomainRuleException("E-4002", 400, "部分退赔金额必须大于 0 且不超过游客诉求金额");
        }
        finalAmount = requestedAmount.setScale(2, RoundingMode.HALF_UP);
      }
      case REJECT -> finalAmount = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
      default -> throw new DomainRuleException("E-4001", 400, "未知的和解方案");
    }

    return new ValidatedResponse(trimmedStatement, plan, finalAmount);
  }

  public record ValidatedResponse(
      String statement, SettlementPlan plan, BigDecimal proposedAmount) {}
}
