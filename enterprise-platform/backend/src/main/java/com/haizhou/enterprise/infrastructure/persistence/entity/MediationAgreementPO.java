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

@TableName("t_mediation_agreement")
public class MediationAgreementPO {

  @TableId(type = IdType.ASSIGN_ID)
  private Long id;

  private Long caseId;
  private String docNo;
  private String complainantName;
  private String respondentName;
  private String disputeSummary;
  private String termsJson;
  private BigDecimal refundAmount;
  private String signedStatus;
  private Integer touristSigned;
  private LocalDateTime touristSignedAt;
  private String signatureStorageKey;
  private String signatureDataUrl;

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

  public String getDocNo() {
    return docNo;
  }

  public void setDocNo(String docNo) {
    this.docNo = docNo;
  }

  public String getComplainantName() {
    return complainantName;
  }

  public void setComplainantName(String complainantName) {
    this.complainantName = complainantName;
  }

  public String getRespondentName() {
    return respondentName;
  }

  public void setRespondentName(String respondentName) {
    this.respondentName = respondentName;
  }

  public String getDisputeSummary() {
    return disputeSummary;
  }

  public void setDisputeSummary(String disputeSummary) {
    this.disputeSummary = disputeSummary;
  }

  public String getTermsJson() {
    return termsJson;
  }

  public void setTermsJson(String termsJson) {
    this.termsJson = termsJson;
  }

  public BigDecimal getRefundAmount() {
    return refundAmount;
  }

  public void setRefundAmount(BigDecimal refundAmount) {
    this.refundAmount = refundAmount;
  }

  public String getSignedStatus() {
    return signedStatus;
  }

  public void setSignedStatus(String signedStatus) {
    this.signedStatus = signedStatus;
  }

  public Integer getTouristSigned() {
    return touristSigned;
  }

  public void setTouristSigned(Integer touristSigned) {
    this.touristSigned = touristSigned;
  }

  public LocalDateTime getTouristSignedAt() {
    return touristSignedAt;
  }

  public void setTouristSignedAt(LocalDateTime touristSignedAt) {
    this.touristSignedAt = touristSignedAt;
  }

  public String getSignatureStorageKey() {
    return signatureStorageKey;
  }

  public void setSignatureStorageKey(String signatureStorageKey) {
    this.signatureStorageKey = signatureStorageKey;
  }

  public String getSignatureDataUrl() {
    return signatureDataUrl;
  }

  public void setSignatureDataUrl(String signatureDataUrl) {
    this.signatureDataUrl = signatureDataUrl;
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
