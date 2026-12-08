package com.haizhou.admin.interfaces.vo;

import java.io.Serializable;
import java.util.List;

public record DashboardOverviewVO(
    String district,
    KpiSummary kpis,
    List<DistrictStat> districtStats,
    List<CategoryStat> categoryStats,
    List<StatusSegment> statusSegments,
    List<MonthlyTrend> monthlyTrends,
    List<SlaTrackerDay> slaTracker30d)
    implements Serializable {

  public record KpiSummary(long total, long active, long nearDue, long overdue, int onTimeRate)
      implements Serializable {}

  public record DistrictStat(String district, long total, long active, long overdue, long closed)
      implements Serializable {}

  public record CategoryStat(String name, long value, String hint) implements Serializable {}

  public record StatusSegment(String label, long value, String tone) implements Serializable {}

  public record MonthlyTrend(String month, long accepted, long closed, long transferred)
      implements Serializable {}

  public record SlaTrackerDay(String dateLabel, String tone, String tooltip)
      implements Serializable {}
}
