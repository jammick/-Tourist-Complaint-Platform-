package com.haizhou.admin.infrastructure.persistence.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.haizhou.admin.infrastructure.persistence.entity.ComplaintCasePO;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;

@Mapper
public interface ComplaintCaseMapper extends BaseMapper<ComplaintCasePO> {

  @Select(
      "SELECT CONCAT(COUNT(*), ':', COALESCE(MAX(updated_at), '1970-01-01 00:00:00'), "
          + "':', COALESCE(SUM(version), 0)) FROM t_complaint_case WHERE deleted = 0")
  String selectDashboardFingerprint();
}
