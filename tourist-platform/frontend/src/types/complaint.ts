export type CaseStatus = '待受理' | '处理中' | '调解中' | '已移送' | '已结案';

export type TimeUrgency = 'normal' | 'near_due' | 'overdue' | 'completed';

export interface TimeInfo {
  text: string;
  urgency: TimeUrgency;
}

export type HaizhouDistrict = '海州区' | '云山区' | '滨湖区';

export type ComplaintCategory =
  | '酒店住宿'
  | '景区门票与OTA'
  | '旅行社与导游'
  | '旅游交通'
  | '餐饮购物';

export type EvidenceKind = 'order' | 'receipt' | 'photo' | 'chat';

export interface EvidenceItem {
  id: string;
  title: string;
  kind: EvidenceKind;
  summary: string;
  capturedAt: string;
  sizeLabel: string;
}

export interface TimelineNode {
  id: string;
  time: string;
  title: string;
  detail: string;
  actor: string;
  actorType: 'system' | 'department' | 'enterprise' | 'tourist';
}

export interface MediationProposal {
  docNo: string;
  createdAt: string;
  summary: string;
  refundAmount: number;
  commitment: string;
  signed: boolean;
  signedAt?: string;
  signatureDataUrl?: string;
}

export interface CaseEvaluation {
  submitted: boolean;
  speedRating: number;
  attitudeRating: number;
  resultRating: number;
  comment: string;
  submittedAt?: string;
  reviewRequested?: boolean;
  reviewReason?: string;
  reviewRequestedAt?: string;
}

export interface ComplaintCase {
  id: string;
  title: string;
  category: ComplaintCategory;
  status: CaseStatus;
  timeInfo: TimeInfo;
  createdAt: string;
  updatedAt: string;
  district: HaizhouDistrict;
  departmentName: string;
  departmentReason: string;
  departmentPhone: string;
  respondentName: string;
  respondentAddress: string;
  incidentDate: string;
  claimAmount: number;
  description: string;
  demands: string;
  complainantName: string;
  complainantPhone: string;
  evidences: EvidenceItem[];
  timeline: TimelineNode[];
  mediation?: MediationProposal;
  evaluation?: CaseEvaluation;
  transferNote?: string;
}

export interface ComplaintDraft {
  step: 1 | 2 | 3;
  narrative: string;
  title: string;
  category: ComplaintCategory;
  district: HaizhouDistrict;
  respondentName: string;
  incidentDate: string;
  claimAmount: string;
  demands: string;
  complainantName: string;
  complainantPhone: string;
  evidences: EvidenceItem[];
  consentChecked: boolean;
  extractedFields: string[];
  updatedAt: string;
}

export interface DemoScenario {
  id: string;
  label: string;
  subtitle: string;
  category: ComplaintCategory;
  district: HaizhouDistrict;
  narrative: string;
  defaultEvidenceKinds: EvidenceKind[];
}

export const ALL_STATUSES: readonly CaseStatus[] = [
  '待受理',
  '处理中',
  '调解中',
  '已移送',
  '已结案',
] as const;

export const ALL_DISTRICTS: readonly HaizhouDistrict[] = [
  '海州区',
  '云山区',
  '滨湖区',
] as const;

export const ALL_CATEGORIES: readonly ComplaintCategory[] = [
  '酒店住宿',
  '景区门票与OTA',
  '旅行社与导游',
  '旅游交通',
  '餐饮购物',
] as const;
