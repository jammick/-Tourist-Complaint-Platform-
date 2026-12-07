import type { CaseStatus, ComplaintCase, ComplaintDraft } from '../types/complaint';
import { extractFromNarrative, type ExtractionResult } from '../utils/extractor';
import {
  formatDateTime,
  generateCaseId,
  getDepartmentByDistrict,
} from '../utils/format';

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

export async function extractComplaintDraft(
  narrative: string,
): Promise<ExtractionResult> {
  await wait(500);
  return extractFromNarrative(narrative);
}

export async function createComplaintCase(
  draft: ComplaintDraft,
): Promise<ComplaintCase> {
  await wait(480);
  const id = generateCaseId();
  const now = formatDateTime();
  const dept = getDepartmentByDistrict(draft.district);
  const parsedAmount = parseFloat(draft.claimAmount);

  return {
    id,
    title: draft.title.trim() || `${draft.category}消费服务纠纷`,
    category: draft.category,
    status: '待受理',
    timeInfo: { text: '剩余 2 工作日', urgency: 'normal' },
    createdAt: now,
    updatedAt: now,
    district: draft.district,
    departmentName: dept.departmentName,
    departmentReason: dept.departmentReason,
    departmentPhone: dept.departmentPhone,
    respondentName: draft.respondentName.trim() || `${draft.district}涉事经营单位`,
    respondentAddress: `海州市${draft.district}（受理后由承办部门进一步核验登记地址）`,
    incidentDate: draft.incidentDate || now.slice(0, 10),
    claimAmount: Number.isFinite(parsedAmount) && parsedAmount > 0 ? parsedAmount : 0,
    description: draft.narrative.trim(),
    demands: draft.demands.trim() || '希望文旅部门协助调解并妥善处理。',
    complainantName: draft.complainantName.trim() || '游客',
    complainantPhone: draft.complainantPhone.trim() || '13812345678',
    evidences: draft.evidences,
    timeline: [
      {
        id: `tl-${Date.now()}`,
        time: now,
        title: '已提交投诉，等待受理审查',
        detail: `材料已发送至${dept.departmentName}，预计 2 个工作日内告知受理结果。`,
        actor: draft.complainantName.trim() || '投诉人',
        actorType: 'tourist',
      },
    ],
  };
}

export async function filterCasesAsync(
  cases: ComplaintCase[],
  params: {
    keyword: string;
    phone: string;
    status: CaseStatus | '全部';
  },
): Promise<ComplaintCase[]> {
  await wait(220);
  const kw = params.keyword.trim().toLowerCase();
  const phoneDigits = params.phone.replace(/\D/g, '');

  return cases.filter((item) => {
    if (params.status !== '全部' && item.status !== params.status) {
      return false;
    }
    if (phoneDigits) {
      const casePhone = item.complainantPhone.replace(/\D/g, '');
      if (!casePhone.includes(phoneDigits)) {
        return false;
      }
    }
    if (kw) {
      const haystack = [
        item.id,
        item.title,
        item.respondentName,
        item.district,
        item.category,
        item.status,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(kw);
    }
    return true;
  });
}

export async function confirmMediationSign(
  signatureDataUrl: string,
): Promise<{ signedAt: string; signatureDataUrl: string }> {
  await wait(420);
  return {
    signedAt: formatDateTime(),
    signatureDataUrl,
  };
}

export async function submitCaseEvaluation(): Promise<{ submittedAt: string }> {
  await wait(360);
  return { submittedAt: formatDateTime() };
}

export async function submitCaseReviewRequest(): Promise<{ requestedAt: string }> {
  await wait(400);
  return { requestedAt: formatDateTime() };
}
