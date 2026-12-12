package com.haizhou.enterprise.infrastructure.persistence.entity;

import com.baomidou.mybatisplus.annotation.FieldFill;
import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableLogic;
import com.baomidou.mybatisplus.annotation.TableName;
import com.baomidou.mybatisplus.annotation.Version;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@TableName("t_enterprise_response")
public class EnterpriseResponsePO {

  @TableId(type = IdType.ASSIGN_ID)
  private Long id;

  private Long caseId;
  private String receiptNo;
  private String responderUnit;
  private String statement;
  private String settlementPlan;
  private BigDecimal proposedAmount;
  private String attachmentsJson;
  private Integer confirmedTruthful;
  private Integer revisionNo;
  private LocalDateTime submittedAt;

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

  public String getReceiptNo() {
    return receiptNo;
  }

  public void setReceiptNo(String receiptNo) {
    this.receiptNo = receiptNo;
  }

  public String getResponderUnit() {
    return responderUnit;
  }

  public void setResponderUnit(String responderUnit) {
    this.responderUnit = responderUnit;
  }

  public String getStatement() {
    return statement;
  }

  public void setStatement(String statement) {
    this.statement = statement;
  }

  public String getSettlementPlan() {
    return settlementPlan;
  }

  public void setSettlementPlan(String settlementPlan) {
    this.settlementPlan = settlementPlan;
  }

  public BigDecimal getProposedAmount() {
    return proposedAmount;
  }

  public void setProposedAmount(BigDecimal proposedAmount) {
    this.proposedAmount = proposedAmount;
  }

  public String getAttachmentsJson() {
    return attachmentsJson;
  }

  public void setAttachmentsJson(String attachmentsJson) {
    this.attachmentsJson = attachmentsJson;
  }

  public Integer getConfirmedTruthful() {
    return confirmedTruthful;
  }

  public void setConfirmedTruthful(Integer confirmedTruthful) {
    this.confirmedTruthful = confirmedTruthful;
  }

  public Integer getRevisionNo() {
    return revisionNo;
  }

  public void setRevisionNo(Integer revisionNo) {
    this.revisionNo = revisionNo;
  }

  public LocalDateTime getSubmittedAt() {
    return submittedAt;
  }

  public void setSubmittedAt(LocalDateTime submittedAt) {
    this.submittedAt = submittedAt;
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
