import { ENTERPRISE_PERSPECTIVE_ALL, INITIAL_ENTERPRISE_CASES } from './mockCases';
import type {
  AiAssist,
  DashboardOverview,
  EnterpriseCase,
  EnterpriseResponseReceipt,
  SubmitResponsePayload,
  UploadedAttachment,
} from '../types/enterprise';
import { formatFileSize, formatTimestamp, generateReceiptNo, getSettlementPlanLabel } from '../utils/format';

const STORAGE_KEY = 'hz_enterprise_web_cases_v2';
const API_BASE = '/api/v1/enterprise';

interface ApiResult<T> {
  code: string;
  message: string;
  data: T;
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
    // Ignore storage quota errors
  }
}

async function tryApi<T>(input: RequestInfo | URL, init?: RequestInit): Promise<T | null> {
  try {
    const resp = await fetch(input, init);
    if (!resp.ok) {
      const body = (await resp.json().catch(() => null)) as ApiResult<unknown> | null;
      if (body && body.message && resp.status < 500) {
        throw new Error(body.message);
      }
      return null;
    }
    const json = (await resp.json()) as ApiResult<T>;
    if (json.code !== 'OK') {
      throw new Error(json.message || '请求失败');
    }
    return json.data;
  } catch (err) {
    if (err instanceof TypeError) {
      // Network unreachable / backend not started -> fall back to offline mock mode
      return null;
    }
    throw err;
  }
}

export async function fetchEnterpriseCases(enterpriseName?: string): Promise<{
  cases: EnterpriseCase[];
  merchants: string[];
}> {
  const params = new URLSearchParams({ page: '1', size: '50' });
  if (enterpriseName && enterpriseName !== ENTERPRISE_PERSPECTIVE_ALL) {
    params.set('enterpriseName', enterpriseName);
  }
  const remote = await tryApi<{
    page: { records: EnterpriseCase[] };
    merchants: string[];
  }>(`${API_BASE}/cases?${params.toString()}`);
  if (remote) {
    return {
      cases: remote.page.records,
      merchants: remote.merchants,
    };
  }

  const localAll = readPersistedCases();
  const merchants = Array.from(new Set(localAll.map((c) => c.enterpriseName))).sort();
  const scoped =
    enterpriseName && enterpriseName !== ENTERPRISE_PERSPECTIVE_ALL
      ? localAll.filter((c) => c.enterpriseName === enterpriseName)
      : localAll;
  return { cases: scoped, merchants };
}

export async function fetchCaseByToken(token: string): Promise<EnterpriseCase | null> {
  try {
    const remote = await tryApi<EnterpriseCase>(`${API_BASE}/cases/by-token/${encodeURIComponent(token)}`);
    if (remote) {
      return remote;
    }
  } catch {
    return null;
  }
  const cases = readPersistedCases();
  return cases.find((item) => item.token === token || `demo-${item.id}` === token) ?? null;
}

export async function uploadEnterpriseAttachment(
  token: string,
  file: File,
): Promise<UploadedAttachment> {
  const formData = new FormData();
  formData.append('file', file);
  const remote = await tryApi<UploadedAttachment>(
    `${API_BASE}/cases/by-token/${encodeURIComponent(token)}/attachments`,
    { method: 'POST', body: formData },
  );
  if (remote) {
    return remote;
  }

  const lower = file.name.toLowerCase();
  const mimeHint: UploadedAttachment['mimeHint'] = lower.endsWith('.pdf')
    ? 'pdf'
    : /\.(png|jpe?g|webp|gif)$/.test(lower)
      ? 'image'
      : 'document';
  return {
    id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: file.name,
    sizeLabel: formatFileSize(file.size || 245760),
    uploadedAt: formatTimestamp().slice(0, 16),
    mimeHint,
  };
}

export async function submitEnterpriseResponse(
  token: string,
  payload: SubmitResponsePayload,
): Promise<EnterpriseCase> {
  const remote = await tryApi<EnterpriseCase>(
    `${API_BASE}/cases/by-token/${encodeURIComponent(token)}/response`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}`,
      },
      body: JSON.stringify(payload),
    },
  );
  if (remote) {
    return remote;
  }

  const cases = readPersistedCases();
  const idx = cases.findIndex((item) => item.token === token || `demo-${item.id}` === token);
  const target = idx >= 0 ? cases[idx] : undefined;
  if (!target) {
    throw new Error('未找到对应的协商工单');
  }
  if (target.status === '已和解' || target.status === '未达成') {
    throw new Error(`工单已处于终态（${target.status}），不可再变更方案`);
  }

  const now = formatTimestamp();
  const revisionNo = (target.receipt?.revisionNo ?? 0) + 1;
  const proposedAmount =
    payload.settlementPlan === 'full_refund'
      ? target.claimAmount
      : payload.settlementPlan === 'reject'
        ? 0
        : payload.proposedAmount;

  const receipt: EnterpriseResponseReceipt = {
    receiptNo: target.receipt?.receiptNo ?? generateReceiptNo(target.id),
    submittedAt: now,
    statement: payload.statement.trim(),
    settlementPlan: payload.settlementPlan,
    proposedAmount,
    attachments: payload.attachments,
    responderUnit: target.enterpriseName,
    confirmedTruthful: payload.confirmedTruthful,
    revisionNo,
  };

  const isReject = payload.settlementPlan === 'reject';
  const planSummary = isReject
    ? '拒绝退赔并结束协商'
    : `${getSettlementPlanLabel(payload.settlementPlan)} ¥${proposedAmount.toFixed(2)}`;

  const updated: EnterpriseCase = {
    ...target,
    status: isReject ? '未达成' : '协商中',
    responseStatus: 'submitted',
    deadlineText: isReject ? '协商未达成' : '协商剩余 7 天',
    deadlineTone: isReject ? 'completed' : 'normal',
    enterpriseResponseSummary: isReject
      ? `企业拒绝退赔（回执号 ${receipt.receiptNo}）`
      : `企业已提交协商方案（${planSummary}，第 ${revisionNo} 轮），等待游客确认。`,
    closeReason: isReject ? receipt.statement : target.closeReason,
    receipt,
    settlementDoc: isReject
      ? target.settlementDoc
        ? { ...target.settlementDoc, signedStatus: '已作废' }
        : null
      : {
          docNo: target.settlementDoc?.docNo ?? `HZ-SETTLE-${target.id.replace('HZ-', '')}`,
          createdAt: now.slice(0, 16),
          complainantName: target.complainantName,
          respondentName: target.enterpriseName,
          disputeSummary: target.complaintSummary,
          terms: [
            `${target.enterpriseName}于双方确认后 3 个工作日内办理${getSettlementPlanLabel(payload.settlementPlan)}人民币 ${proposedAmount.toFixed(2)} 元。`,
            `企业书面承诺：${receipt.statement}`,
          ],
          refundAmount: proposedAmount,
          signedStatus: '待确认',
          touristSigned: false,
        },
    timeline: [
      ...target.timeline.map((t) => ({ ...t, current: false })),
      {
        id: `tl-${Date.now()}`,
        time: now.slice(0, 16),
        title: isReject ? '企业拒绝退赔并结束协商' : `企业提交协商退赔方案（第 ${revisionNo} 轮）`,
        actor: target.enterpriseName,
        description: `回执编号 ${receipt.receiptNo}（${planSummary}）。`,
        current: true,
      },
    ],
  };

  const next = [...cases];
  next[idx] = updated;
  writePersistedCases(next);
  return updated;
}

export async function terminateNegotiation(
  token: string,
  reason: string,
): Promise<EnterpriseCase> {
  const remote = await tryApi<EnterpriseCase>(
    `${API_BASE}/cases/by-token/${encodeURIComponent(token)}/terminate`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}`,
      },
      body: JSON.stringify({ reason }),
    },
  );
  if (remote) {
    return remote;
  }

  const cases = readPersistedCases();
  const idx = cases.findIndex((item) => item.token === token || `demo-${item.id}` === token);
  const target = idx >= 0 ? cases[idx] : undefined;
  if (!target) {
    throw new Error('未找到对应的协商工单');
  }
  const now = formatTimestamp().slice(0, 16);
  const updated: EnterpriseCase = {
    ...target,
    status: '未达成',
    deadlineText: '协商未达成',
    deadlineTone: 'completed',
    closeReason: reason.trim(),
    settlementDoc: target.settlementDoc
      ? { ...target.settlementDoc, signedStatus: '已作废' }
      : null,
    timeline: [
      ...target.timeline.map((t) => ({ ...t, current: false })),
      {
        id: `tl-${Date.now()}`,
        time: now,
        title: '企业主动终止协商',
        actor: target.enterpriseName,
        description: `终止说明：${reason.trim()}`,
        current: true,
      },
    ],
  };
  const next = [...cases];
  next[idx] = updated;
  writePersistedCases(next);
  return updated;
}

export async function decideAiAssist(
  token: string,
  decision: 'accepted' | 'modified' | 'ignored',
  modifiedNote?: string,
): Promise<AiAssist | null> {
  const remote = await tryApi<AiAssist>(
    `${API_BASE}/cases/by-token/${encodeURIComponent(token)}/ai-decision`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ decision, modifiedNote }),
    },
  );
  if (remote) {
    return remote;
  }

  const cases = readPersistedCases();
  const idx = cases.findIndex((item) => item.token === token || `demo-${item.id}` === token);
  const target = idx >= 0 ? cases[idx] : undefined;
  if (!target || !target.aiAssist) {
    return null;
  }
  const updatedAi: AiAssist = {
    ...target.aiAssist,
    state: decision,
    modifiedNote: modifiedNote ?? target.aiAssist.modifiedNote,
  };
  const next = [...cases];
  next[idx] = { ...target, aiAssist: updatedAi };
  writePersistedCases(next);
  return updatedAi;
}

export async function downloadSettlementPdf(
  token: string,
  fallbackCase?: EnterpriseCase,
): Promise<void> {
  try {
    const resp = await fetch(`${API_BASE}/cases/by-token/${encodeURIComponent(token)}/settlement/pdf`);
    if (resp.ok) {
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `settlement-${token}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      return;
    }
  } catch {
    // Fall back to printable document preview below
  }

  if (!fallbackCase?.settlementDoc) {
    throw new Error('当前工单尚未生成电子和解协议书');
  }
  const doc = fallbackCase.settlementDoc;
  const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>${doc.docNo}</title>
    <style>body{font-family:"PingFang SC","Microsoft YaHei",sans-serif;padding:48px;color:#09090b;max-width:720px;margin:0 auto;line-height:1.8;}
    h1{text-align:center;font-size:22px;margin-bottom:8px;} .meta{text-align:center;color:#52525b;font-size:13px;margin-bottom:28px;}
    .watermark{color:#a1a1aa;font-size:12px;margin-top:32px;text-align:center;}</style></head>
    <body><h1>涉旅消费争议协商和解协议书</h1>
    <div class="meta">协议编号：${doc.docNo} &nbsp; 工单编号：${fallbackCase.id} &nbsp; 日期：${doc.createdAt}</div>
    <p><strong>消费者：</strong>${doc.complainantName}<br/><strong>涉事经营企业：</strong>${doc.respondentName}</p>
    <p><strong>争议事实摘要：</strong><br/>${doc.disputeSummary}</p>
    <p><strong>协商达成条款：</strong></p><ul>${doc.terms.map((t) => `<li>${t}</li>`).join('')}</ul>
    <p><strong>约定退赔金额：</strong>人民币 ¥${doc.refundAmount.toFixed(2)}</p>
    <p><strong>签署状态：</strong>${doc.signedStatus}${doc.touristSignedAt ? `（签字时间：${doc.touristSignedAt}）` : ''}</p>
    <div class="watermark">[演示样例 · 双方自主协商协议]</div></body></html>`;
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  window.open(url, '_blank', 'noopener,noreferrer');
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export async function fetchDashboardOverview(enterpriseName?: string): Promise<DashboardOverview> {
  const params = new URLSearchParams();
  if (enterpriseName && enterpriseName !== ENTERPRISE_PERSPECTIVE_ALL) {
    params.set('enterpriseName', enterpriseName);
  }
  const remote = await tryApi<DashboardOverview>(
    `${API_BASE}/dashboard/overview${params.toString() ? `?${params.toString()}` : ''}`,
  );
  if (remote) {
    return remote;
  }

  const all = readPersistedCases();
  const merchants = Array.from(new Set(all.map((c) => c.enterpriseName))).sort();
  const scoped =
    enterpriseName && enterpriseName !== ENTERPRISE_PERSPECTIVE_ALL
      ? all.filter((c) => c.enterpriseName === enterpriseName)
      : all;

  const pending = scoped.filter((c) => c.status === '待处理').length;
  const negotiating = scoped.filter((c) => c.status === '协商中').length;
  const settled = scoped.filter((c) => c.status === '已和解').length;
  const unsettled = scoped.filter((c) => c.status === '未达成').length;
  const nearDue = scoped.filter((c) => c.deadlineTone === 'warning').length;
  const overdue = scoped.filter((c) => c.deadlineTone === 'overdue').length;
  const closedTotal = settled + unsettled;
  const totalRefundAmount = scoped
    .filter((c) => c.status === '已和解')
    .reduce((acc, c) => acc + (c.settlementDoc?.refundAmount ?? c.receipt?.proposedAmount ?? 0), 0);

  const catMap = new Map<string, number>();
  for (const item of scoped) {
    catMap.set(item.category, (catMap.get(item.category) ?? 0) + 1);
  }
  const categoryStats = Array.from(catMap.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([name, value]) => ({ name, value, hint: '件' }));

  const rankMap = new Map<string, EnterpriseCase[]>();
  for (const item of all) {
    const arr = rankMap.get(item.enterpriseName) ?? [];
    arr.push(item);
    rankMap.set(item.enterpriseName, arr);
  }
  const merchantRanks = Array.from(rankMap.entries())
    .map(([merchant, items]) => ({
      merchant,
      total: items.length,
      settled: items.filter((c) => c.status === '已和解').length,
      pending: items.filter((c) => c.status === '待处理').length,
      refundAmount: items
        .filter((c) => c.status === '已和解')
        .reduce((acc, c) => acc + (c.settlementDoc?.refundAmount ?? 0), 0),
    }))
    .sort((a, b) => b.total - a.total);

  const scale = Math.max(0.25, scoped.length / 12);
  return {
    enterpriseName:
      enterpriseName && enterpriseName !== ENTERPRISE_PERSPECTIVE_ALL ? enterpriseName : '全部入驻商家',
    merchants,
    kpis: {
      total: scoped.length,
      pending,
      negotiating,
      settled,
      unsettled,
      nearDue,
      overdue,
      responseOnTimeRate:
        scoped.length > 0 ? Math.round(((scoped.length - overdue) / scoped.length) * 100) : 100,
      settlementRate: closedTotal > 0 ? Math.round((settled / closedTotal) * 100) : 100,
      totalRefundAmount,
    },
    categoryStats,
    statusSegments: [
      { label: '待处理', value: pending, tone: 'brand' },
      { label: '协商中', value: negotiating, tone: 'teal' },
      { label: '已和解', value: settled, tone: 'success' },
      { label: '未达成', value: unsettled, tone: 'warning' },
    ],
    merchantRanks,
    monthlyTrends: [
      { month: '7月', incoming: Math.round(9 * scale), settled: Math.round(7 * scale), unsettled: 1 },
      { month: '8月', incoming: Math.round(14 * scale), settled: Math.round(11 * scale), unsettled: 2 },
      { month: '9月', incoming: Math.round(10 * scale), settled: Math.round(8 * scale), unsettled: 1 },
      { month: '10月', incoming: Math.round(15 * scale), settled: Math.round(12 * scale), unsettled: 2 },
      { month: '11月', incoming: Math.round(11 * scale), settled: Math.round(9 * scale), unsettled: 1 },
      { month: '12月', incoming: scoped.length, settled, unsettled },
    ],
    slaTracker30d: Array.from({ length: 30 }, (_, idx) => {
      const day = idx + 1;
      const dateLabel = `11/${String(day).padStart(2, '0')}`;
      if (day === 29 && overdue > 0) {
        return { dateLabel, tone: 'danger', tooltip: `${dateLabel} · 存在 24h 超期未响应 ${overdue} 件` };
      }
      if ((day === 24 || day === 28) && nearDue > 0) {
        return { dateLabel, tone: 'warning', tooltip: `${dateLabel} · 临期响应提醒 ${nearDue} 件` };
      }
      return { dateLabel, tone: 'success', tooltip: `${dateLabel} · 企业 24h 首次响应达标 100%` };
    }),
  };
}

export async function exportDashboardData(
  format: 'csv' | 'json',
  enterpriseName?: string,
): Promise<void> {
  const params = new URLSearchParams({ format });
  if (enterpriseName && enterpriseName !== ENTERPRISE_PERSPECTIVE_ALL) {
    params.set('enterpriseName', enterpriseName);
  }
  try {
    const resp = await fetch(`${API_BASE}/dashboard/export?${params.toString()}`);
    if (resp.ok) {
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `haizhou-enterprise-${format === 'csv' ? 'cases.csv' : 'kpi.json'}`;
      a.click();
      URL.revokeObjectURL(url);
      return;
    }
  } catch {
    // Offline fallback
  }

  if (format === 'csv') {
    const { cases } = await fetchEnterpriseCases(enterpriseName);
    const header = ['工单编号', '标题', '涉及企业', '所在片区', '类型', '状态', '时限', '诉求金额'];
    const rows = cases.map((c) => [
      c.id,
      c.title,
      c.enterpriseName,
      c.district,
      c.category,
      c.status,
      c.deadlineText,
      c.claimAmount.toFixed(2),
    ]);
    const csvContent =
      '\uFEFF' +
      [header, ...rows]
        .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
        .join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'haizhou-enterprise-cases.csv';
    a.click();
    URL.revokeObjectURL(url);
  } else {
    const overview = await fetchDashboardOverview(enterpriseName);
    const blob = new Blob([JSON.stringify(overview, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'haizhou-enterprise-kpi.json';
    a.click();
    URL.revokeObjectURL(url);
  }
}

export async function resetEnterpriseDemoData(): Promise<{
  cases: EnterpriseCase[];
  merchants: string[];
}> {
  await tryApi<unknown>(`${API_BASE}/demo/reset`, { method: 'POST' }).catch(() => null);
  const fresh = cloneInitialCases();
  writePersistedCases(fresh);
  return fetchEnterpriseCases(ENTERPRISE_PERSPECTIVE_ALL);
}
