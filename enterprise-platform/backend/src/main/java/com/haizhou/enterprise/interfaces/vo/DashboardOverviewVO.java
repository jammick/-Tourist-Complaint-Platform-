package com.haizhou.enterprise.interfaces.vo;

import java.io.Serializable;
import java.math.BigDecimal;
import java.util.List;

public record DashboardOverviewVO(
    String enterpriseName,
    List<String> merchants,
    KpiSummary kpis,
    List<CategoryStat> categoryStats,
    List<StatusSegment> statusSegments,
    List<MerchantRank> merchantRanks,
    List<MonthlyTrend> monthlyTrends,
    List<SlaTrackerDay> slaTracker30d)
    implements Serializable {

  public record KpiSummary(
      long total,
      long pending,
      long negotiating,
      long settled,
      long unsettled,
      long nearDue,
      long overdue,
      int responseOnTimeRate,
      int settlementRate,
      BigDecimal totalRefundAmount)
      implements Serializable {}

  public record CategoryStat(String name, long value, String hint) implements Serializable {}

  public record StatusSegment(String label, long value, String tone) implements Serializable {}

  public record MerchantRank(
      String merchant, long total, long settled, long pending, BigDecimal refundAmount)
      implements Serializable {}

  public record MonthlyTrend(String month, long incoming, long settled, long unsettled)
      implements Serializable {}

  public record SlaTrackerDay(String dateLabel, String tone, String tooltip)
      implements Serializable {}
}
