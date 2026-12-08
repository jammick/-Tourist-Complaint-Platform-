package com.haizhou.enterprise.interfaces.vo;

public record TimelineNodeVO(
    String id, String time, String title, String actor, String description, boolean current) {}
