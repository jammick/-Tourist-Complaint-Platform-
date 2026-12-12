package com.haizhou.enterprise.infrastructure.ai;

import com.haizhou.enterprise.domain.port.AiExtensionPort;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import org.springframework.stereotype.Component;

@Component
public class NoOpAiExtensionAdapter implements AiExtensionPort {

  @Override
  public AiAssistSuggestion suggestNegotiation(
      String category, String title, String summary, BigDecimal claimAmount) {
    BigDecimal normalized =
        claimAmount == null ? BigDecimal.ZERO : claimAmount.setScale(2, RoundingMode.HALF_UP);
    BigDecimal minAmount =
        normalized.multiply(new BigDecimal("0.60")).setScale(2, RoundingMode.HALF_UP);
    BigDecimal maxAmount = normalized;
    String plan =
        normalized.compareTo(new BigDecimal("500")) <= 0 ? "full_refund" : "partial_refund";

    List<String> points =
        List.of(
            "问题分类：" + (category == null ? "涉旅消费纠纷" : category) + "，建议在 24 小时响应窗口内主动联系确认细节。",
            "金额参考：诉求金额 ¥"
                + normalized.toPlainString()
                + "，同类消费争议常见协商落点在 ¥"
                + minAmount.toPlainString()
                + " ~ ¥"
                + maxAmount.toPlainString()
                + " 区间。",
            "沟通提示：先对体验落差致歉，再说明核查凭据与具体退赔或权益补偿方案，提升一次和解率。");

    String draftReply =
        "您好，感谢您直连反馈「"
            + (title == null ? "消费体验问题" : title)
            + "」。我方已第一时间核实相关消费凭据与服务记录，对造成的不佳体验深表歉意。经综合评估，愿为您协调办理人民币 "
            + (plan.equals("full_refund") ? maxAmount.toPlainString() : minAmount.toPlainString())
            + " 元退赔补偿，诚邀您在线确认协商方案。";

    return new AiAssistSuggestion(
        "匹配度：中（启发式兜底）", points, plan, minAmount, maxAmount, draftReply, "pending", null);
  }
}
