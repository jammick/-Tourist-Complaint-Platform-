package com.haizhou.admin.infrastructure.persistence.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.haizhou.admin.infrastructure.persistence.entity.CaseTimelinePO;
import org.apache.ibatis.annotations.Mapper;

@Mapper
public interface CaseTimelineMapper extends BaseMapper<CaseTimelinePO> {}
