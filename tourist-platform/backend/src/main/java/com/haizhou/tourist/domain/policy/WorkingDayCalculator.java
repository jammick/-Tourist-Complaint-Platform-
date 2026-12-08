package com.haizhou.tourist.domain.policy;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Set;

public class WorkingDayCalculator {

  public boolean isWorkingDay(
      LocalDate date, Set<LocalDate> explicitHolidays, Set<LocalDate> explicitWorkdays) {
    if (explicitHolidays != null && explicitHolidays.contains(date)) {
      return false;
    }
    if (explicitWorkdays != null && explicitWorkdays.contains(date)) {
      return true;
    }
    DayOfWeek dow = date.getDayOfWeek();
    return dow != DayOfWeek.SATURDAY && dow != DayOfWeek.SUNDAY;
  }

  public LocalDateTime addWorkingDays(
      LocalDateTime start,
      int workingDays,
      Set<LocalDate> explicitHolidays,
      Set<LocalDate> explicitWorkdays) {
    if (workingDays <= 0) {
      return start;
    }
    LocalDateTime cursor = start;
    int counted = 0;
    while (counted < workingDays) {
      cursor = cursor.plusDays(1);
      if (isWorkingDay(cursor.toLocalDate(), explicitHolidays, explicitWorkdays)) {
        counted++;
      }
    }
    return cursor;
  }
}
