package com.haizhou.tourist.infrastructure.persistence.entity;

import com.baomidou.mybatisplus.annotation.FieldFill;
import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableLogic;
import com.baomidou.mybatisplus.annotation.TableName;
import java.time.LocalDateTime;

@TableName("t_complaint_draft")
public class ComplaintDraftPO {

  @TableId(type = IdType.ASSIGN_ID)
  private Long id;

  private String clientKey;
  private Integer step;
  private String narrative;
  private String title;
  private String category;
  private String district;
  private String respondentName;
  private String incidentDate;
  private String claimAmount;
  private String demands;
  private String complainantName;
  private String complainantPhoneEnc;
  private String complainantPhoneMasked;
  private String evidencesJson;
  private Integer consentChecked;
  private String extractedFieldsJson;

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

  public String getClientKey() {
    return clientKey;
  }

  public void setClientKey(String clientKey) {
    this.clientKey = clientKey;
  }

  public Integer getStep() {
    return step;
  }

  public void setStep(Integer step) {
    this.step = step;
  }

  public String getNarrative() {
    return narrative;
  }

  public void setNarrative(String narrative) {
    this.narrative = narrative;
  }

  public String getTitle() {
    return title;
  }

  public void setTitle(String title) {
    this.title = title;
  }

  public String getCategory() {
    return category;
  }

  public void setCategory(String category) {
    this.category = category;
  }

  public String getDistrict() {
    return district;
  }

  public void setDistrict(String district) {
    this.district = district;
  }

  public String getRespondentName() {
    return respondentName;
  }

  public void setRespondentName(String respondentName) {
    this.respondentName = respondentName;
  }

  public String getIncidentDate() {
    return incidentDate;
  }

  public void setIncidentDate(String incidentDate) {
    this.incidentDate = incidentDate;
  }

  public String getClaimAmount() {
    return claimAmount;
  }

  public void setClaimAmount(String claimAmount) {
    this.claimAmount = claimAmount;
  }

  public String getDemands() {
    return demands;
  }

  public void setDemands(String demands) {
    this.demands = demands;
  }

  public String getComplainantName() {
    return complainantName;
  }

  public void setComplainantName(String complainantName) {
    this.complainantName = complainantName;
  }

  public String getComplainantPhoneEnc() {
    return complainantPhoneEnc;
  }

  public void setComplainantPhoneEnc(String complainantPhoneEnc) {
    this.complainantPhoneEnc = complainantPhoneEnc;
  }

  public String getComplainantPhoneMasked() {
    return complainantPhoneMasked;
  }

  public void setComplainantPhoneMasked(String complainantPhoneMasked) {
    this.complainantPhoneMasked = complainantPhoneMasked;
  }

  public String getEvidencesJson() {
    return evidencesJson;
  }

  public void setEvidencesJson(String evidencesJson) {
    this.evidencesJson = evidencesJson;
  }

  public Integer getConsentChecked() {
    return consentChecked;
  }

  public void setConsentChecked(Integer consentChecked) {
    this.consentChecked = consentChecked;
  }

  public String getExtractedFieldsJson() {
    return extractedFieldsJson;
  }

  public void setExtractedFieldsJson(String extractedFieldsJson) {
    this.extractedFieldsJson = extractedFieldsJson;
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
