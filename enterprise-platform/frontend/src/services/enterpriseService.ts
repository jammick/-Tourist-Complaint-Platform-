import { ENTERPRISE_IDENTITY, INITIAL_ENTERPRISE_CASES } from './mockCases';
import type {
  EnterpriseCase,
  EnterpriseResponseReceipt,
  SubmitResponsePayload,
} from '../types/enterprise';
import { formatTimestamp, generateReceiptNo, getSettlementPlanLabel } from '../utils/format';

const STORAGE_KEY = 'hz_enterprise_web_cases_v1';

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function cloneInitialCases(): EnterpriseCase[] {
  return structuredClone(INITIAL_ENTERPRISE_CASES);
}

function readPersistedCases(): EnterpriseCase[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = cloneInitialCases();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as EnterpriseCase[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return cloneInitialCases();
    }
    return parsed;
  } catch {
    return cloneInitialCases();
  }
}

function writePersistedCases(cases: EnterpriseCase[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cases));
  } catch {
    // Ignore storage quota errors in restricted demo environments
  }
}

export async function fetchEnterpriseCases(): Promise<EnterpriseCase[]> {
  await delay(180);
  return readPersistedCases();
}

export async function fetchCaseByToken(token: string): Promise<EnterpriseCase | null> {
  await delay(160);
  const cases = readPersistedCases();
  return cases.find((item) => item.token === token || `demo-${item.id}` === token) ?? null;
}

export async function submitEnterpriseResponse(
  token: string,
  payload: SubmitResponsePayload,
): Promise<EnterpriseCase> {
  await delay(320);
  const cases = readPersistedCases();
  const targetIndex = cases.findIndex(
    (item) => item.token === token || `demo-${item.id}` === token,
  );
  if (targetIndex === -1) {
    throw new Error('未找到对应的协查工单，请核对链接是否有效。');
  }

  const current = cases[targetIndex];
  if (!current) {
    throw new Error('工单数据读取异常。');
  }

  const nowStr = formatTimestamp(new Date());
  const receipt: EnterpriseResponseReceipt = {
    receiptNo: generateReceiptNo(current.id),
    submittedAt: nowStr,
    statement: payload.statement.trim(),
    settlementPlan: payload.settlementPlan,
    proposedAmount: payload.settlementPlan === 'reject' ? 0 : payload.proposedAmount,
    attachments: payload.attachments,
    responderUnit: ENTERPRISE_IDENTITY.name,
    confirmedTruthful: payload.confirmedTruthful,
  };

  const planSummary =
    payload.settlementPlan === 'reject'
      ? '不同意退赔方案，已附情况说明'
      : `${getSettlementPlanLabel(payload.settlementPlan)} ¥${receipt.proposedAmount.toFixed(2)}`;

  const updatedTimeline = [
    ...current.timeline.map((node) => ({ ...node, current: false })),
    {
      id: `tl-${current.id}-${Date.now()}`,
      time: nowStr.slice(0, 16),
      title: '企业已提交正式答辩与和解回执',
      actor: ENTERPRISE_IDENTITY.name,
      description: `回执编号 ${receipt.receiptNo}（${planSummary}），已同步至承办单位审核。`,
      current: true,
    },
  ];

  const updatedCase: EnterpriseCase = {
    ...current,
    responseStatus: 'submitted',
    status: current.status === '已结案' ? '已结案' : '调解中',
    deadlineText: '已回执',
    deadlineTone: 'completed',
    receipt,
    timeline: updatedTimeline,
  };

  const nextCases = [...cases];
  nextCases[targetIndex] = updatedCase;
  writePersistedCases(nextCases);

  return updatedCase;
}

export async function resetEnterpriseDemoData(): Promise<EnterpriseCase[]> {
  await delay(160);
  const seed = cloneInitialCases();
  writePersistedCases(seed);
  return seed;
}
