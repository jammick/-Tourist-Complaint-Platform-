import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  ComplaintCase,
  ComplaintDraft,
  DemoScenario,
  EvidenceItem,
} from '../types/complaint';
import {
  createEvidenceFromKind,
  DEMO_PHONE,
  INITIAL_CASES,
} from '../services/mockData';
import { formatDateOnly, formatDateTime } from '../utils/format';

export function createEmptyDraft(): ComplaintDraft {
  return {
    step: 1,
    narrative: '',
    title: '',
    category: '酒店住宿',
    district: '海州区',
    respondentName: '',
    incidentDate: formatDateOnly(),
    claimAmount: '',
    demands: '',
    complainantName: '',
    complainantPhone: '',
    evidences: [],
    consentChecked: false,
    extractedFields: [],
    updatedAt: '',
  };
}

interface ComplaintStore {
  cases: ComplaintCase[];
  draft: ComplaintDraft;
  updateDraft: (patch: Partial<ComplaintDraft>) => void;
  addDraftEvidence: (evidence: EvidenceItem) => void;
  removeDraftEvidence: (id: string) => void;
  applyScenarioToDraft: (scenario: DemoScenario) => void;
  clearDraft: () => void;
  addCase: (newCase: ComplaintCase) => void;
  upsertCase: (remoteCase: ComplaintCase) => void;
  signMediation: (
    caseId: string,
    signedAt: string,
    signatureDataUrl: string,
  ) => void;
  rejectNegotiation: (caseId: string, closedAt: string, reason: string) => void;
  saveEvaluation: (
    caseId: string,
    payload: {
      speedRating: number;
      attitudeRating: number;
      resultRating: number;
      comment: string;
      submittedAt: string;
    },
  ) => void;
  resetDemoData: () => void;
}

export const useComplaintStore = create<ComplaintStore>()(
  persist(
    (set) => ({
      cases: INITIAL_CASES,
      draft: createEmptyDraft(),

      updateDraft: (patch) =>
        set((state) => ({
          draft: {
            ...state.draft,
            ...patch,
            updatedAt: formatDateTime(),
          },
        })),

      addDraftEvidence: (evidence) =>
        set((state) => ({
          draft: {
            ...state.draft,
            evidences: [...state.draft.evidences, evidence],
            updatedAt: formatDateTime(),
          },
        })),

      removeDraftEvidence: (id) =>
        set((state) => ({
          draft: {
            ...state.draft,
            evidences: state.draft.evidences.filter((e) => e.id !== id),
            updatedAt: formatDateTime(),
          },
        })),

      applyScenarioToDraft: (scenario) =>
        set(() => ({
          draft: {
            ...createEmptyDraft(),
            step: 1,
            narrative: scenario.narrative,
            category: scenario.category,
            district: scenario.district,
            complainantName: '林致远',
            complainantPhone: DEMO_PHONE,
            evidences: scenario.defaultEvidenceKinds.map((kind) =>
              createEvidenceFromKind(kind, formatDateTime()),
            ),
            updatedAt: formatDateTime(),
          },
        })),

      clearDraft: () => set({ draft: createEmptyDraft() }),

      addCase: (newCase) =>
        set((state) => ({
          cases: [newCase, ...state.cases.filter((c) => c.id !== newCase.id)],
        })),

      upsertCase: (remoteCase) =>
        set((state) => {
          const exists = state.cases.some((c) => c.id === remoteCase.id);
          return {
            cases: exists
              ? state.cases.map((c) =>
                  c.id === remoteCase.id
                    ? { ...remoteCase, complainantPhone: c.complainantPhone || DEMO_PHONE }
                    : c,
                )
              : [{ ...remoteCase, complainantPhone: remoteCase.complainantPhone || DEMO_PHONE }, ...state.cases],
          };
        }),

      signMediation: (caseId, signedAt, signatureDataUrl) =>
        set((state) => ({
          cases: state.cases.map((item) => {
            if (item.id !== caseId || !item.mediation) {
              return item;
            }
            return {
              ...item,
              status: '已和解',
              timeInfo: { text: '已达成和解', urgency: 'completed' },
              updatedAt: signedAt,
              mediation: {
                ...item.mediation,
                signed: true,
                signedAt,
                signatureDataUrl,
              },
              evaluation: item.evaluation ?? {
                submitted: false,
                speedRating: 0,
                attitudeRating: 0,
                resultRating: 0,
                comment: '',
              },
              timeline: [
                {
                  id: `tl-sign-${Date.now()}`,
                  time: signedAt,
                  title: '游客签字确认达成和解',
                  detail: `双方已确认《${item.mediation.docNo}》，约定退款 ¥${item.mediation.refundAmount} 将按协议约定原路退回。`,
                  actor: item.complainantName,
                  actorType: 'tourist',
                },
                ...item.timeline,
              ],
            };
          }),
        })),

      rejectNegotiation: (caseId, closedAt, reason) =>
        set((state) => ({
          cases: state.cases.map((item) => {
            if (item.id !== caseId) {
              return item;
            }
            return {
              ...item,
              status: '未达成',
              timeInfo: { text: '协商未达成', urgency: 'completed' },
              updatedAt: closedAt,
              closeReason: reason,
              evaluation: item.evaluation ?? {
                submitted: false,
                speedRating: 0,
                attitudeRating: 0,
                resultRating: 0,
                comment: '',
              },
              timeline: [
                {
                  id: `tl-reject-${Date.now()}`,
                  time: closedAt,
                  title: '游客拒绝方案并结束协商',
                  detail: `游客选择不接受当前方案，结束本次协商（状态：未达成）。原因：${reason}`,
                  actor: item.complainantName,
                  actorType: 'tourist',
                },
                ...item.timeline,
              ],
            };
          }),
        })),

      saveEvaluation: (caseId, payload) =>
        set((state) => ({
          cases: state.cases.map((item) => {
            if (item.id !== caseId) {
              return item;
            }
            return {
              ...item,
              updatedAt: payload.submittedAt,
              evaluation: {
                submitted: true,
                speedRating: payload.speedRating,
                attitudeRating: payload.attitudeRating,
                resultRating: payload.resultRating,
                comment: payload.comment,
                submittedAt: payload.submittedAt,
              },
              timeline: [
                {
                  id: `tl-eval-${Date.now()}`,
                  time: payload.submittedAt,
                  title: '游客提交协商满意度评价',
                  detail: `响应速度 ${payload.speedRating} 星 · 沟通态度 ${payload.attitudeRating} 星 · 协商结果 ${payload.resultRating} 星。`,
                  actor: item.complainantName,
                  actorType: 'tourist',
                },
                ...item.timeline,
              ],
            };
          }),
        })),

      resetDemoData: () =>
        set({
          cases: INITIAL_CASES,
          draft: createEmptyDraft(),
        }),
    }),
    {
      name: 'haizhou-tourist-h5-store-v2',
    },
  ),
);
