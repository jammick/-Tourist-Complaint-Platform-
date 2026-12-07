/**
 * 企业协查与应答端核心类型定义
 * 对应需求：A-RESP（企业应答）、BR-01（时限）、BR-03（脱敏显示）
 */

export type CaseStatus = '待受理' | '处理中' | '调解中' | '已移送' | '已结案';

export type ResponseStatus = 'pending' | 'submitted';

export type DeadlineTone = 'normal' | 'warning' | 'overdue' | 'completed';

export type SettlementPlan = 'full_refund' | 'partial_refund' | 'reject';

export type InboxNavKey = 'all' | 'pending' | 'submitted';

export interface EvidenceItem {
  id: string;
  title: string;
  category: '订单凭证' | '现场照片' | '支付账单' | '沟通记录' | '行程合同';
  uploadedAt: string;
  fileSize: string;
  summary: string;
  /** 模拟凭证结构化字段，供离线预览弹窗展示 */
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
}

export interface EnterpriseCase {
  id: string;
  /** 免登录直达链接 token，如 demo-HZ-202612-0001 */
  token: string;
  title: string;
  category: string;
  enterpriseName: string;
  jurisdictionUnit: string;
  handlerName: string;
  complainantName: string;
  /** 脱敏手机号，如 138****5678 */
  complainantPhoneMasked: string;
  incidentDate: string;
  submittedAt: string;
  claimAmount: number;
  status: CaseStatus;
  responseStatus: ResponseStatus;
  deadlineText: string;
  deadlineTone: DeadlineTone;
  deadlineDueAt: string;
  /** 简明投诉事由（已脱敏） */
  complaintSummary: string;
  /** 游客具体诉求 */
  complainantDemand: string;
  /** 主管部门协查提示 */
  investigationNote: string;
  evidences: EvidenceItem[];
  timeline: TimelineNode[];
  receipt?: EnterpriseResponseReceipt;
}

export interface SubmitResponsePayload {
  statement: string;
  settlementPlan: SettlementPlan;
  proposedAmount: number;
  attachments: UploadedAttachment[];
  confirmedTruthful: boolean;
}
