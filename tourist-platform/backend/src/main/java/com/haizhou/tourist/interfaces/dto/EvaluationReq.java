package com.haizhou.tourist.interfaces.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

public record EvaluationReq(
    @Min(value = 1, message = "评分最小为 1 星") @Max(value = 5, message = "评分最大为 5 星") int speedRating,
    @Min(value = 1, message = "评分最小为 1 星") @Max(value = 5, message = "评分最大为 5 星")
        int attitudeRating,
    @Min(value = 1, message = "评分最小为 1 星") @Max(value = 5, message = "评分最大为 5 星") int resultRating,
    @Size(max = 500, message = "评价留言不能超过 500 字") String comment) {}
