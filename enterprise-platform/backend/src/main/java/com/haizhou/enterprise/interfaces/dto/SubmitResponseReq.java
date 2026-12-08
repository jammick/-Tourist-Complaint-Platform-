package com.haizhou.enterprise.interfaces.dto;

import com.haizhou.enterprise.interfaces.vo.UploadedAttachmentVO;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.util.List;

public record SubmitResponseReq(
    @NotBlank(message = "书面答辩说明不能为空") String statement,
    @NotBlank(message = "和解方案不能为空") String settlementPlan,
    BigDecimal proposedAmount,
    List<UploadedAttachmentVO> attachments,
    @NotNull(message = "请确认真实性声明") Boolean confirmedTruthful) {}
