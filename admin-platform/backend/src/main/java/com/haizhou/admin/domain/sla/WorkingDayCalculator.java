package com.haizhou.admin.domain.sla;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;

public class WorkingDayCalculator {

  public boolean isWorkingDay(LocalDate date, HolidayCalendar calendar) {
    if (calendar != null) {
      if (calendar.isExplicitHoliday(date)) {
        return false;
      }
      if (calendar.isExplicitWorkday(date)) {
        return true;
      }
    }
    DayOfWeek dow = date.getDayOfWeek();
    return dow != DayOfWeek.SATURDAY && dow != DayOfWeek.SUNDAY;
  }

  public LocalDateTime addWorkingDays(
      LocalDateTime start, int workingDays, HolidayCalendar calendar) {
    if (workingDays <= 0) {
      return start;
    }
    LocalDateTime cursor = start;
    int counted = 0;
    while (counted < workingDays) {
      cursor = cursor.plusDays(1);
      if (isWorkingDay(cursor.toLocalDate(), calendar)) {
        counted++;
      }
    }
    return cursor;
  }
}
