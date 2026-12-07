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
  signMediation: (
    caseId: string,
    signedAt: string,
    signatureDataUrl: string,
  ) => void;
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
  saveReviewRequest: (
    caseId: string,
    reason: string,
    requestedAt: string,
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
            complainantName: '林女士',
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
          cases: [newCase, ...state.cases],
        })),

      signMediation: (caseId, signedAt, signatureDataUrl) =>
        set((state) => ({
          cases: state.cases.map((item) => {
            if (item.id !== caseId || !item.mediation) {
              return item;
            }
            return {
              ...item,
              status: '已结案',
              timeInfo: { text: '按期办结', urgency: 'completed' },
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
                  title: '已完成调解协议书手写确认，案件结案',
                  detail: `双方已确认《${item.mediation.docNo}》，约定退款 ¥${item.mediation.refundAmount} 将按协议约定原路退回。`,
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
                ...item.evaluation,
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
                  title: '已提交结案满意度评价',
                  detail: `办理速度 ${payload.speedRating} 星 · 服务态度 ${payload.attitudeRating} 星 · 处理结果 ${payload.resultRating} 星。`,
                  actor: item.complainantName,
                  actorType: 'tourist',
                },
                ...item.timeline,
              ],
            };
          }),
        })),

      saveReviewRequest: (caseId, reason, requestedAt) =>
        set((state) => ({
          cases: state.cases.map((item) => {
            if (item.id !== caseId) {
              return item;
            }
            return {
              ...item,
              updatedAt: requestedAt,
              evaluation: {
                submitted: item.evaluation?.submitted ?? false,
                speedRating: item.evaluation?.speedRating ?? 0,
                attitudeRating: item.evaluation?.attitudeRating ?? 0,
                resultRating: item.evaluation?.resultRating ?? 0,
                comment: item.evaluation?.comment ?? '',
                submittedAt: item.evaluation?.submittedAt,
                reviewRequested: true,
                reviewReason: reason,
                reviewRequestedAt: requestedAt,
              },
              timeline: [
                {
                  id: `tl-review-${Date.now()}`,
                  time: requestedAt,
                  title: '已提交结果复核申请',
                  detail: `复核理由：${reason}。已转交督办科室在 5 个工作日内复查回复。`,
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
      name: 'haizhou-tourist-h5-store-v1',
    },
  ),
);
