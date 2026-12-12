package com.haizhou.enterprise.infrastructure.persistence.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.haizhou.enterprise.infrastructure.persistence.entity.DesensitizedCasePO;
import java.util.List;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;

/**
 * Desensitized case mapper. All custom queries explicitly project non-sensitive columns and never
 * select complainant_phone_enc or complainant_phone_hash.
 */
@Mapper
public interface DesensitizedCaseMapper extends BaseMapper<DesensitizedCasePO> {

  String SAFE_COLUMNS =
      "id, case_no, title, category, status, district, "
          + "respondent_name, respondent_type, respondent_address, incident_date, claim_amount, "
          + "summary, description, demands, complainant_name, complainant_phone_masked, "
          + "urgency, time_text, remaining_hours, deadline_due_at, "
          + "enterprise_token, enterprise_responded, enterprise_response_summary, "
          + "close_reason, ai_ext_json, version, deleted, created_at, updated_at";

  @Select(
      "SELECT "
          + SAFE_COLUMNS
          + " FROM t_complaint_case WHERE deleted = 0 AND enterprise_token = #{token}")
  DesensitizedCasePO selectByTokenDesensitized(@Param("token") String token);

  @Select(
      "SELECT "
          + SAFE_COLUMNS
          + " FROM t_complaint_case WHERE deleted = 0 ORDER BY remaining_hours ASC, updated_at DESC")
  List<DesensitizedCasePO> selectInboxDesensitized();

  @Select(
      "SELECT CONCAT(COUNT(*), '-', COALESCE(MAX(updated_at), '1970-01-01'), '-', COALESCE(SUM(version), 0)) "
          + "FROM t_complaint_case WHERE deleted = 0")
  String selectDashboardFingerprint();
}
