package com.haizhou.admin.application.service;

import com.haizhou.admin.domain.sla.HolidayCalendar;
import com.haizhou.admin.infrastructure.persistence.entity.SysHolidayPO;
import com.haizhou.admin.infrastructure.persistence.mapper.SysHolidayMapper;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.springframework.stereotype.Service;

@Service
public class HolidayCalendarService {

  private final SysHolidayMapper sysHolidayMapper;

  public HolidayCalendarService(SysHolidayMapper sysHolidayMapper) {
    this.sysHolidayMapper = sysHolidayMapper;
  }

  public HolidayCalendar loadCalendar() {
    List<SysHolidayPO> rows = sysHolidayMapper.selectList(null);
    Set<LocalDate> holidays = new HashSet<>();
    Set<LocalDate> workdays = new HashSet<>();
    for (SysHolidayPO row : rows) {
      if ("HOLIDAY".equalsIgnoreCase(row.getDayType())) {
        holidays.add(row.getHolidayDate());
      } else if ("WORKDAY".equalsIgnoreCase(row.getDayType())) {
        workdays.add(row.getHolidayDate());
      }
    }
    return HolidayCalendar.of(holidays, workdays);
  }
}
