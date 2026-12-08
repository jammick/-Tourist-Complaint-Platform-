package com.haizhou.admin.interfaces.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RemarkReq(
    @NotBlank(message = "操作标题不能为空") @Size(max = 64, message = "操作标题过长") String action,
    @NotBlank(message = "批示或备注内容不能为空") @Size(max = 1000, message = "内容不能超过 1000 字") String detail,
    String visibility) {}
