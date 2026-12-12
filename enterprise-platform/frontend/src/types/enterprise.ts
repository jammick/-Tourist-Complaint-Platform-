/**
 * 企业协商与运营看板核心类型定义
 * 对应需求：E-01~E-09、AI-02~AI-03、BR-01~BR-08
 */

export type CaseStatus = '待处理' | '协商中' | '已和解' | '未达成';

export type ResponseStatus = 'pending' | 'submitted';

export type DeadlineTone = 'normal' | 'warning' | 'overdue' | 'completed';

export type SettlementPlan = 'full_refund' | 'partial_refund' | 'reject';

export type InboxNavKey = 'all' | 'pending' | 'negotiating' | 'closed' | 'dashboard';

export interface EvidenceItem {
  id: string;
  title: string;
  category: '订单凭证' | '现场照片' | '支付凭据' | '沟通记录' | '行程合同' | string;
  uploadedAt: string;
  fileSize: string;
  summary: string;
  previewMeta: {
    docNo: string;
    issuer: string;
    highlight: string;
    detailLines: string[];
  };
}

export interface TimelineNode {
  id: string;
  time: string;
  title: string;
  actor: string;
  description: string;
  current?: boolean;
}

export interface UploadedAttachment {
  id: string;
  name: string;
  sizeLabel: string;
  uploadedAt: string;
  mimeHint: 'image' | 'pdf' | 'document';
}

export interface EnterpriseResponseReceipt {
  receiptNo: string;
  submittedAt: string;
  statement: string;
  settlementPlan: SettlementPlan;
  proposedAmount: number;
  attachments: UploadedAttachment[];
  responderUnit: string;
  confirmedTruthful: boolean;
  revisionNo?: number;
}

export interface AiAssist {
  confidenceLabel: string;
  summaryPoints: string[];
  suggestedPlan: SettlementPlan;
  suggestedMinAmount: number;
  suggestedMaxAmount: number;
  draftReply: string;
  state: 'pending' | 'accepted' | 'modified' | 'ignored';
  modifiedNote?: string | null;
}

export interface SettlementDoc {
  docNo: string;
  createdAt: string;
  complainantName: string;
  respondentName: string;
  disputeSummary: string;
  terms: string[];
  refundAmount: number;
  signedStatus: string;
  touristSigned: boolean;
  touristSignedAt?: string;
}

export interface EnterpriseCase {
  id: string;
  token: string;
  title: string;
  category: string;
  enterpriseName: string;
  district: string;
  respondentAddress?: string;
  complainantName: string;
  complainantPhoneMasked: string;
  incidentDate: string;
  submittedAt: string;
  claimAmount: number;
  status: CaseStatus;
  responseStatus: ResponseStatus;
  deadlineText: string;
  deadlineTone: DeadlineTone;
  deadlineDueAt: string;
  complaintSummary: string;
  complainantDemand: string;
  enterpriseResponseSummary?: string | null;
  closeReason?: string | null;
  evidences: EvidenceItem[];
  timeline: TimelineNode[];
  receipt?: EnterpriseResponseReceipt | null;
  aiAssist?: AiAssist | null;
  settlementDoc?: SettlementDoc | null;
  version?: number;
}

export interface SubmitResponsePayload {
  statement: string;
  settlementPlan: SettlementPlan;
  proposedAmount: number;
  attachments: UploadedAttachment[];
  confirmedTruthful: boolean;
}

export interface DashboardOverview {
  enterpriseName: string;
  merchants: string[];
  kpis: {
    total: number;
    pending: number;
    negotiating: number;
    settled: number;
    unsettled: number;
    nearDue: number;
    overdue: number;
    responseOnTimeRate: number;
    settlementRate: number;
    totalRefundAmount: number;
  };
  categoryStats: Array<{ name: string; value: number; hint: string }>;
  statusSegments: Array<{ label: string; value: number; tone: string }>;
  merchantRanks: Array<{
    merchant: string;
    total: number;
    settled: number;
    pending: number;
    refundAmount: number;
  }>;
  monthlyTrends: Array<{
    month: string;
    incoming: number;
    settled: number;
    unsettled: number;
  }>;
  slaTracker30d: Array<{
    dateLabel: string;
    tone: 'success' | 'warning' | 'danger' | 'neutral';
    tooltip: string;
  }>;
}
