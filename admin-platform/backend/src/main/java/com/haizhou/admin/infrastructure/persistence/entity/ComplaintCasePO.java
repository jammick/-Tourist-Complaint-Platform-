package com.haizhou.admin.infrastructure.persistence.entity;

import com.baomidou.mybatisplus.annotation.FieldFill;
import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableLogic;
import com.baomidou.mybatisplus.annotation.TableName;
import com.baomidou.mybatisplus.annotation.Version;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@TableName("t_complaint_case")
public class ComplaintCasePO {

  @TableId(type = IdType.ASSIGN_ID)
  private Long id;

  private String caseNo;
  private String title;
  private String category;
  private String status;
  private String district;
  private String departmentName;
  private String departmentReason;
  private String departmentPhone;
  private String respondentName;
  private String respondentType;
  private String respondentAddress;
  private LocalDate incidentDate;
  private BigDecimal claimAmount;
  private String summary;
  private String description;
  private String demands;
  private String complainantName;
  private String complainantPhoneEnc;
  private String complainantPhoneMasked;
  private String complainantPhoneHash;
  private String assigneeName;
  private String urgency;
  private String timeText;
  private Integer remainingHours;
  private LocalDateTime deadlineDueAt;
  private Integer clockPaused;
  private LocalDateTime clockPausedAt;
  private String clockPauseReason;
  private Long pausedTotalSeconds;
  private String enterpriseToken;
  private Integer enterpriseResponded;
  private String enterpriseResponseSummary;
  private String investigationNote;
  private String transferNote;
  private String aiExtJson;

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

  public String getCaseNo() {
    return caseNo;
  }

  public void setCaseNo(String caseNo) {
    this.caseNo = caseNo;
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

  public String getStatus() {
    return status;
  }

  public void setStatus(String status) {
    this.status = status;
  }

  public String getDistrict() {
    return district;
  }

  public void setDistrict(String district) {
    this.district = district;
  }

  public String getDepartmentName() {
    return departmentName;
  }

  public void setDepartmentName(String departmentName) {
    this.departmentName = departmentName;
  }

  public String getDepartmentReason() {
    return departmentReason;
  }

  public void setDepartmentReason(String departmentReason) {
    this.departmentReason = departmentReason;
  }

  public String getDepartmentPhone() {
    return departmentPhone;
  }

  public void setDepartmentPhone(String departmentPhone) {
    this.departmentPhone = departmentPhone;
  }

  public String getRespondentName() {
    return respondentName;
  }

  public void setRespondentName(String respondentName) {
    this.respondentName = respondentName;
  }

  public String getRespondentType() {
    return respondentType;
  }

  public void setRespondentType(String respondentType) {
    this.respondentType = respondentType;
  }

  public String getRespondentAddress() {
    return respondentAddress;
  }

  public void setRespondentAddress(String respondentAddress) {
    this.respondentAddress = respondentAddress;
  }

  public LocalDate getIncidentDate() {
    return incidentDate;
  }

  public void setIncidentDate(LocalDate incidentDate) {
    this.incidentDate = incidentDate;
  }

  public BigDecimal getClaimAmount() {
    return claimAmount;
  }

  public void setClaimAmount(BigDecimal claimAmount) {
    this.claimAmount = claimAmount;
  }

  public String getSummary() {
    return summary;
  }

  public void setSummary(String summary) {
    this.summary = summary;
  }

  public String getDescription() {
    return description;
  }

  public void setDescription(String description) {
    this.description = description;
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

  public String getComplainantPhoneHash() {
    return complainantPhoneHash;
  }

  public void setComplainantPhoneHash(String complainantPhoneHash) {
    this.complainantPhoneHash = complainantPhoneHash;
  }

  public String getAssigneeName() {
    return assigneeName;
  }

  public void setAssigneeName(String assigneeName) {
    this.assigneeName = assigneeName;
  }

  public String getUrgency() {
    return urgency;
  }

  public void setUrgency(String urgency) {
    this.urgency = urgency;
  }

  public String getTimeText() {
    return timeText;
  }

  public void setTimeText(String timeText) {
    this.timeText = timeText;
  }

  public Integer getRemainingHours() {
    return remainingHours;
  }

  public void setRemainingHours(Integer remainingHours) {
    this.remainingHours = remainingHours;
  }

  public LocalDateTime getDeadlineDueAt() {
    return deadlineDueAt;
  }

  public void setDeadlineDueAt(LocalDateTime deadlineDueAt) {
    this.deadlineDueAt = deadlineDueAt;
  }

  public Integer getClockPaused() {
    return clockPaused;
  }

  public void setClockPaused(Integer clockPaused) {
    this.clockPaused = clockPaused;
  }

  public LocalDateTime getClockPausedAt() {
    return clockPausedAt;
  }

  public void setClockPausedAt(LocalDateTime clockPausedAt) {
    this.clockPausedAt = clockPausedAt;
  }

  public String getClockPauseReason() {
    return clockPauseReason;
  }

  public void setClockPauseReason(String clockPauseReason) {
    this.clockPauseReason = clockPauseReason;
  }

  public Long getPausedTotalSeconds() {
    return pausedTotalSeconds;
  }

  public void setPausedTotalSeconds(Long pausedTotalSeconds) {
    this.pausedTotalSeconds = pausedTotalSeconds;
  }

  public String getEnterpriseToken() {
    return enterpriseToken;
  }

  public void setEnterpriseToken(String enterpriseToken) {
    this.enterpriseToken = enterpriseToken;
  }

  public Integer getEnterpriseResponded() {
    return enterpriseResponded;
  }

  public void setEnterpriseResponded(Integer enterpriseResponded) {
    this.enterpriseResponded = enterpriseResponded;
  }

  public String getEnterpriseResponseSummary() {
    return enterpriseResponseSummary;
  }

  public void setEnterpriseResponseSummary(String enterpriseResponseSummary) {
    this.enterpriseResponseSummary = enterpriseResponseSummary;
  }

  public String getInvestigationNote() {
    return investigationNote;
  }

  public void setInvestigationNote(String investigationNote) {
    this.investigationNote = investigationNote;
  }

  public String getTransferNote() {
    return transferNote;
  }

  public void setTransferNote(String transferNote) {
    this.transferNote = transferNote;
  }

  public String getAiExtJson() {
    return aiExtJson;
  }

  public void setAiExtJson(String aiExtJson) {
    this.aiExtJson = aiExtJson;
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
