package com.haizhou.tourist.infrastructure.persistence.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.haizhou.tourist.infrastructure.persistence.entity.ComplaintDraftPO;
import org.apache.ibatis.annotations.Delete;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

@Mapper
public interface ComplaintDraftMapper extends BaseMapper<ComplaintDraftPO> {

  @Delete("DELETE FROM t_complaint_draft WHERE client_key = #{clientKey}")
  int physicalDeleteByClientKey(@Param("clientKey") String clientKey);

  @Delete("DELETE FROM t_complaint_draft")
  int physicalDeleteAll();
}
