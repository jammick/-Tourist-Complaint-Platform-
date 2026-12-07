// Core domain types for Haizhou Tourism Complaint Admin Platform (C-/A-/AI-/BR-)

export type CaseStatus = '待受理' | '处理中' | '调解中' | '已移送' | '已结案';

export type District = '海州区' | '云山区' | '滨湖区';

export type CaseCategory =
  | '酒店住宿'
  | 'OTA退改'
  | '跟团强制购物'
  | '景区票务'
  | '餐饮消费'
  | '导游服务';

export type UserRole = '受理员' | '承办员' | '督办领导';

export type UrgencyLevel = 'normal' | 'near_due' | 'overdue';

export type EvidenceKind = 'hotel_room' | 'ota_order' | 'receipt' | 'chat' | 'contract' | 'ticket';

export interface EvidenceItem {
  id: string;
  title: string;
  typeLabel: string;
  uploadedAt: string;
  summary: string;
  kind: EvidenceKind;
}

export interface TimelineEvent {
  id: string;
  timestamp: string;
  actor: string;
  role: string;
  action: string;
  detail: string;
  isSystem?: boolean;
}

export interface LawReference {
  code: string;
  title: string;
  article: string;
  summary: string;
}

export interface AssistRecommendation {
  confidenceLabel: '匹配度：高' | '匹配度：中';
  suggestedDistrict: District;
  jurisdictionBasis: string;
  categoryTag: CaseCategory;
  summaryPoints: string[];
  lawRefs: LawReference[];
  draftNotice: string;
  state: 'pending' | 'accepted' | 'modified' | 'ignored';
  modifiedNote?: string;
}

export interface MediationAgreement {
  docNo: string;
  createdAt: string;
  complainantName: string;
  respondentName: string;
  disputeSummary: string;
  terms: string[];
  refundAmount: number;
  signedStatus: '待签章' | '已达成' | '已终止';
}

export interface ComplaintCase {
  id: string;
  caseNo: string;
  title: string;
  category: CaseCategory;
  status: CaseStatus;
  district: District;
  urgency: UrgencyLevel;
  timeText: string;
  remainingHours: number; // negative for overdue, positive for remaining, 0 for closed/transferred
  complainantName: string;
  complainantPhoneMasked: string;
  complainantPhoneFull: string;
  respondentName: string;
  respondentType: string;
  claimAmount: number;
  createdAt: string;
  updatedAt: string;
  assignee: string;
  summary: string;
  description: string;
  evidences: EvidenceItem[];
  timeline: TimelineEvent[];
  assist: AssistRecommendation;
  mediation: MediationAgreement;
  enterpriseResponded: boolean;
  enterpriseResponseSummary?: string;
  clockPaused?: boolean;
  clockPauseReason?: string;
}
