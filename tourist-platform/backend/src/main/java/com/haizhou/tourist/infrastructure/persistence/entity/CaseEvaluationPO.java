package com.haizhou.tourist.infrastructure.persistence.entity;

import com.baomidou.mybatisplus.annotation.FieldFill;
import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableLogic;
import com.baomidou.mybatisplus.annotation.TableName;
import com.baomidou.mybatisplus.annotation.Version;
import java.time.LocalDateTime;

@TableName("t_case_evaluation")
public class CaseEvaluationPO {

  @TableId(type = IdType.ASSIGN_ID)
  private Long id;

  private Long caseId;
  private Integer speedRating;
  private Integer attitudeRating;
  private Integer resultRating;
  private String comment;
  private Integer submitted;
  private LocalDateTime submittedAt;
  private Integer reviewRequested;
  private String reviewReason;
  private LocalDateTime reviewRequestedAt;

  @Version private Integer version;

  @TableLogic private Integer deleted;

  @TableField(fill = FieldFill.INSERT)
  private LocalDateTime createdAt;

  @TableField(fill = FieldFill.INSERT_UPDATE)
  private LocalDateTime updatedAt;

  public Long getId() {
    return id;
  }

  public void setId(Long id) {
    this.id = id;
  }

  public Long getCaseId() {
    return caseId;
  }

  public void setCaseId(Long caseId) {
    this.caseId = caseId;
  }

  public Integer getSpeedRating() {
    return speedRating;
  }

  public void setSpeedRating(Integer speedRating) {
    this.speedRating = speedRating;
  }

  public Integer getAttitudeRating() {
    return attitudeRating;
  }

  public void setAttitudeRating(Integer attitudeRating) {
    this.attitudeRating = attitudeRating;
  }

  public Integer getResultRating() {
    return resultRating;
  }

  public void setResultRating(Integer resultRating) {
    this.resultRating = resultRating;
  }

  public String getComment() {
    return comment;
  }

  public void setComment(String comment) {
    this.comment = comment;
  }

  public Integer getSubmitted() {
    return submitted;
  }

  public void setSubmitted(Integer submitted) {
    this.submitted = submitted;
  }

  public LocalDateTime getSubmittedAt() {
    return submittedAt;
  }

  public void setSubmittedAt(LocalDateTime submittedAt) {
    this.submittedAt = submittedAt;
  }

  public Integer getReviewRequested() {
    return reviewRequested;
  }

  public void setReviewRequested(Integer reviewRequested) {
    this.reviewRequested = reviewRequested;
  }

  public String getReviewReason() {
    return reviewReason;
  }

  public void setReviewReason(String reviewReason) {
    this.reviewReason = reviewReason;
  }

  public LocalDateTime getReviewRequestedAt() {
    return reviewRequestedAt;
  }

  public void setReviewRequestedAt(LocalDateTime reviewRequestedAt) {
    this.reviewRequestedAt = reviewRequestedAt;
  }

  public Integer getVersion() {
    return version;
  }

  public void setVersion(Integer version) {
    this.version = version;
  }

  public Integer getDeleted() {
    return deleted;
  }

  public void setDeleted(Integer deleted) {
    this.deleted = deleted;
  }

  public LocalDateTime getCreatedAt() {
    return createdAt;
  }

  public void setCreatedAt(LocalDateTime createdAt) {
    this.createdAt = createdAt;
  }

  public LocalDateTime getUpdatedAt() {
    return updatedAt;
  }

  public void setUpdatedAt(LocalDateTime updatedAt) {
    this.updatedAt = updatedAt;
  }
}
