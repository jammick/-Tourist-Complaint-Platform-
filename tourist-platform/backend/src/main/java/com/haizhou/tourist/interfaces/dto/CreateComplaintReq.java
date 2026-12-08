package com.haizhou.tourist.interfaces.dto;

import com.haizhou.tourist.interfaces.vo.EvidenceVO;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import java.math.BigDecimal;
import java.util.List;

public record CreateComplaintReq(
    String title,
    @NotBlank(message = "投诉类型不能为空") String category,
    @NotBlank(message = "事发区县不能为空") String district,
    String respondentName,
    String incidentDate,
    @DecimalMin(value = "0.00", message = "诉求金额不能为负数") BigDecimal claimAmount,
    String description,
    String demands,
    @NotBlank(message = "投诉人姓名不能为空") String complainantName,
    @NotBlank(message = "联系手机号不能为空") @Pattern(regexp = "^1\\d{10}$", message = "请输入 11 位有效手机号")
        String complainantPhone,
    Boolean consentChecked,
    List<EvidenceVO> evidences,
    List<String> extractedFields) {}
