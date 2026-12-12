import type { CaseStatus, ComplaintCase, ComplaintDraft } from '../types/complaint';
import { extractFromNarrative, type ExtractionResult } from '../utils/extractor';
import { formatDateTime, generateCaseId } from '../utils/format';

const API_BASE = '/api/v1/tourist';
const JWT_STORAGE_KEY = 'hz_tourist_jwt_cache';

interface ApiResult<T> {
  code: string;
  message: string;
  data: T;
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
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
      return null;
    }
    throw err;
  }
}

async function ensureDemoJwt(phone: string): Promise<string | null> {
  const digits = phone.replace(/\D/g, '') || '13812345678';
  try {
    const cachedRaw = window.sessionStorage.getItem(JWT_STORAGE_KEY);
    if (cachedRaw) {
      const cached = JSON.parse(cachedRaw) as { phone: string; token: string };
      if (cached.phone === digits && cached.token) {
        return cached.token;
      }
    }
  } catch {
    // Ignore storage error
  }

  const verified = await tryApi<{ accessToken: string }>(`${API_BASE}/auth/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone: digits, code: '123456' }),
  }).catch(() => null);

  if (verified?.accessToken) {
    try {
      window.sessionStorage.setItem(
        JWT_STORAGE_KEY,
        JSON.stringify({ phone: digits, token: verified.accessToken }),
      );
    } catch {
      // Ignore
    }
    return verified.accessToken;
  }
  return null;
}

export async function extractComplaintDraft(
  narrative: string,
): Promise<ExtractionResult> {
  await wait(420);
  return extractFromNarrative(narrative);
}

export async function createComplaintCase(
  draft: ComplaintDraft,
): Promise<ComplaintCase> {
  const parsedAmount = parseFloat(draft.claimAmount);
  const claimAmount = Number.isFinite(parsedAmount) && parsedAmount > 0 ? parsedAmount : 0;

  const remote = await tryApi<ComplaintCase>(`${API_BASE}/complaints`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Idempotency-Key': crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}`,
    },
    body: JSON.stringify({
      title: draft.title.trim() || `${draft.category}消费协商反馈`,
      category: draft.category,
      district: draft.district,
      respondentName: draft.respondentName.trim() || `${draft.district}涉事商户`,
      incidentDate: draft.incidentDate,
      claimAmount,
      description: draft.narrative.trim(),
      demands: draft.demands.trim() || '希望涉事商家尽快响应并与本人沟通协商解决。',
      complainantName: draft.complainantName.trim() || '游客',
      complainantPhone: draft.complainantPhone.trim() || '13812345678',
      evidences: draft.evidences,
      consentChecked: draft.consentChecked,
    }),
  }).catch(() => null);

  if (remote) {
    return {
      ...remote,
      complainantPhone: draft.complainantPhone.trim() || '13812345678',
    };
  }

  await wait(420);
  const id = generateCaseId();
  const now = formatDateTime();
  const respondentName = draft.respondentName.trim() || `${draft.district}涉事商户`;

  return {
    id,
    title: draft.title.trim() || `${draft.category}消费协商反馈`,
    category: draft.category,
    status: '待处理',
    timeInfo: { text: '待商家 24h 内响应', urgency: 'normal' },
    createdAt: now,
    updatedAt: now,
    district: draft.district,
    respondentName,
    respondentAddress: `海州市${draft.district}`,
    incidentDate: draft.incidentDate || now.slice(0, 10),
    claimAmount,
    description: draft.narrative.trim(),
    demands: draft.demands.trim() || '希望涉事商家尽快响应并与本人沟通协商解决。',
    complainantName: draft.complainantName.trim() || '游客',
    complainantPhone: draft.complainantPhone.trim() || '13812345678',
    evidences: draft.evidences,
    timeline: [
      {
        id: `tl-${Date.now()}`,
        time: now,
        title: '提交直达客诉反馈',
        detail: `反馈及证据已直达涉事企业「${respondentName}」，等待商家 24 小时内响应协商。`,
        actor: draft.complainantName.trim() || '游客',
        actorType: 'tourist',
      },
    ],
  };
}

export async function fetchCaseDetailAsync(caseId: string): Promise<ComplaintCase | null> {
  return tryApi<ComplaintCase>(`${API_BASE}/complaints/${encodeURIComponent(caseId)}`).catch(
    () => null,
  );
}

export async function fetchRemoteComplaintsList(params: {
  keyword?: string;
  phone?: string;
  status?: CaseStatus | '全部';
}): Promise<ComplaintCase[] | null> {
  const qs = new URLSearchParams({ page: '1', size: '50' });
  if (params.keyword?.trim()) qs.set('keyword', params.keyword.trim());
  if (params.phone?.replace(/\D/g, '')) qs.set('phone', params.phone.replace(/\D/g, ''));
  if (params.status && params.status !== '全部') qs.set('status', params.status);

  const remote = await tryApi<{ records: Array<ComplaintCase & { complainantPhone?: string }> }>(
    `${API_BASE}/complaints?${qs.toString()}`,
  ).catch(() => null);
  if (!remote) return null;

  return remote.records.map((item) => ({
    ...item,
    complainantPhone: item.complainantPhone ?? item.complainantPhoneMasked ?? '',
    respondentAddress: item.respondentAddress ?? `海州市${item.district}`,
    incidentDate: item.incidentDate ?? '',
    description: item.description ?? '',
    demands: item.demands ?? '',
    evidences: item.evidences ?? [],
    timeline: item.timeline ?? [],
  }));
}

export async function filterCasesAsync(
  cases: ComplaintCase[],
  params: {
    keyword: string;
    phone: string;
    status: CaseStatus | '全部';
  },
): Promise<ComplaintCase[]> {
  const remoteList = await fetchRemoteComplaintsList(params);
  if (remoteList) {
    return remoteList;
  }

  await wait(180);
  const kw = params.keyword.trim().toLowerCase();
  const phoneDigits = params.phone.replace(/\D/g, '');

  return cases.filter((item) => {
    if (params.status !== '全部' && item.status !== params.status) {
      return false;
    }
    if (phoneDigits) {
      const casePhone = item.complainantPhone.replace(/\D/g, '');
      const masked = (item.complainantPhoneMasked ?? '').replace(/\D/g, '');
      if (!casePhone.includes(phoneDigits) && !masked.includes(phoneDigits.slice(-4))) {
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
  caseId: string,
  ownerPhone: string,
  signatureDataUrl: string,
): Promise<{
  signedAt: string;
  signatureDataUrl: string;
  remoteCase?: ComplaintCase;
}> {
  const jwt = await ensureDemoJwt(ownerPhone);
  if (jwt) {
    const remote = await tryApi<ComplaintCase>(
      `${API_BASE}/complaints/${encodeURIComponent(caseId)}/negotiation/confirm`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${jwt}`,
          'Idempotency-Key': crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}`,
        },
        body: JSON.stringify({ signatureDataUrl }),
      },
    ).catch((err) => {
      throw err;
    });
    if (remote) {
      return {
        signedAt: remote.mediation?.signedAt ?? formatDateTime(),
        signatureDataUrl,
        remoteCase: remote,
      };
    }
  }

  await wait(360);
  return {
    signedAt: formatDateTime(),
    signatureDataUrl,
  };
}

export async function rejectNegotiationAsync(
  caseId: string,
  ownerPhone: string,
  reason: string,
): Promise<{ closedAt: string; reason: string; remoteCase?: ComplaintCase }> {
  const jwt = await ensureDemoJwt(ownerPhone);
  if (jwt) {
    const remote = await tryApi<ComplaintCase>(
      `${API_BASE}/complaints/${encodeURIComponent(caseId)}/negotiation/reject`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${jwt}`,
          'Idempotency-Key': crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}`,
        },
        body: JSON.stringify({ reason }),
      },
    ).catch((err) => {
      throw err;
    });
    if (remote) {
      return {
        closedAt: remote.updatedAt ?? formatDateTime(),
        reason: remote.closeReason ?? reason,
        remoteCase: remote,
      };
    }
  }

  await wait(360);
  return {
    closedAt: formatDateTime(),
    reason,
  };
}

export async function submitCaseEvaluation(
  caseId: string,
  ownerPhone: string,
  payload: {
    speedRating: number;
    attitudeRating: number;
    resultRating: number;
    comment: string;
  },
): Promise<{ submittedAt: string; remoteCase?: ComplaintCase }> {
  const jwt = await ensureDemoJwt(ownerPhone);
  if (jwt) {
    const remote = await tryApi<ComplaintCase>(
      `${API_BASE}/complaints/${encodeURIComponent(caseId)}/evaluation`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${jwt}`,
          'Idempotency-Key': crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}`,
        },
        body: JSON.stringify(payload),
      },
    ).catch((err) => {
      throw err;
    });
    if (remote) {
      return {
        submittedAt: remote.evaluation?.submittedAt ?? formatDateTime(),
        remoteCase: remote,
      };
    }
  }

  await wait(320);
  return { submittedAt: formatDateTime() };
}

export async function resetTouristDemoBackend(): Promise<void> {
  await tryApi<unknown>(`${API_BASE}/demo/reset`, { method: 'POST' }).catch(() => null);
}
