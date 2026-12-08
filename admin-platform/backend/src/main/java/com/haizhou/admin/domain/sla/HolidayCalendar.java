package com.haizhou.admin.domain.sla;

import java.time.LocalDate;
import java.util.Set;

public interface HolidayCalendar {

  boolean isExplicitHoliday(LocalDate date);

  boolean isExplicitWorkday(LocalDate date);

  static HolidayCalendar of(Set<LocalDate> holidays, Set<LocalDate> extraWorkdays) {
    Set<LocalDate> holidaySet = holidays == null ? Set.of() : Set.copyOf(holidays);
    Set<LocalDate> workdaySet = extraWorkdays == null ? Set.of() : Set.copyOf(extraWorkdays);
    return new HolidayCalendar() {
      @Override
      public boolean isExplicitHoliday(LocalDate date) {
        return holidaySet.contains(date);
      }

      @Override
      public boolean isExplicitWorkday(LocalDate date) {
        return workdaySet.contains(date);
      }
    };
  }
}
