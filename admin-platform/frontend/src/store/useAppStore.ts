import { create } from 'zustand';
import type { CaseStatus, ComplaintCase, District, UserRole } from '../types/case';
import { loadStoredCases, resetCasesMock, saveStoredCases } from '../services/caseService';

function nowTimestamp(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

interface AppState {
  cases: ComplaintCase[];
  role: UserRole;
  searchQuery: string;
  sidebarOpen: boolean;
  cmdOpen: boolean;
  isResetting: boolean;

  setRole: (role: UserRole) => void;
  setSearchQuery: (q: string) => void;
  toggleSidebar: () => void;
  setCmdOpen: (open: boolean) => void;
  resetDemoData: () => Promise<void>;

  acceptAndAssignCase: (id: string, district: District, assignee: string) => void;
  transitionCaseStatus: (
    id: string,
    nextStatus: CaseStatus,
    actionLabel: string,
    reason: string
  ) => void;
  updateAssistState: (
    id: string,
    state: 'accepted' | 'modified' | 'ignored',
    modifiedNote?: string
  ) => void;
  toggleClockPause: (id: string, reason?: string) => void;
  addTimelineNote: (id: string, action: string, detail: string) => void;
  updateMediationRefund: (id: string, amount: number) => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  cases: loadStoredCases(),
  role: '受理员',
  searchQuery: '',
  sidebarOpen: true,
  cmdOpen: false,
  isResetting: false,

  setRole: (role) => set({ role }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  setCmdOpen: (cmdOpen) => set({ cmdOpen }),

  resetDemoData: async () => {
    set({ isResetting: true });
    const fresh = await resetCasesMock(200);
    set({ cases: fresh, searchQuery: '', isResetting: false });
  },

  acceptAndAssignCase: (id, district, assignee) => {
    const role = get().role;
    const updated = get().cases.map((c) => {
      if (c.id !== id) return c;
      const next: ComplaintCase = {
        ...c,
        status: '处理中',
        district,
        assignee,
        urgency: 'normal',
        timeText: '剩余 60 天',
        remainingHours: 60 * 24,
        updatedAt: nowTimestamp(),
        timeline: [
          ...c.timeline,
          {
            id: `tl-${Date.now()}`,
            timestamp: nowTimestamp(),
            actor: role === '受理员' ? '王芳' : '值班人员',
            role,
            action: '确认受理并分派',
            detail: `核定管辖地为 ${district}，分派承办员：${assignee}，启动 60 日办结计时。`,
          },
        ],
      };
      return next;
    });
    saveStoredCases(updated);
    set({ cases: updated });
  },

  transitionCaseStatus: (id, nextStatus, actionLabel, reason) => {
    const role = get().role;
    const updated = get().cases.map((c) => {
      if (c.id !== id) return c;
      let nextTimeText = c.timeText;
      let nextUrgency = c.urgency;
      let nextRemaining = c.remainingHours;
      let nextSigned = c.mediation.signedStatus;

      if (nextStatus === '已结案') {
        nextTimeText = '按期办结';
        nextUrgency = 'normal';
        nextRemaining = 0;
        nextSigned = actionLabel.includes('不予受理') ? '已终止' : '已达成';
      } else if (nextStatus === '已移送') {
        nextTimeText = '已移送执法';
        nextUrgency = 'normal';
        nextRemaining = 0;
        nextSigned = '已终止';
      } else if (nextStatus === '调解中') {
        nextUrgency = c.urgency === 'overdue' ? 'overdue' : 'normal';
      }

      return {
        ...c,
        status: nextStatus,
        timeText: nextTimeText,
        urgency: nextUrgency,
        remainingHours: nextRemaining,
        updatedAt: nowTimestamp(),
        mediation: {
          ...c.mediation,
          signedStatus: nextSigned,
        },
        timeline: [
          ...c.timeline,
          {
            id: `tl-${Date.now()}`,
            timestamp: nowTimestamp(),
            actor: role === '受理员' ? '王芳' : role === '承办员' ? '陈明' : '林督办',
            role,
            action: actionLabel,
            detail: reason,
          },
        ],
      };
    });
    saveStoredCases(updated);
    set({ cases: updated });
  },

  updateAssistState: (id, state, modifiedNote) => {
    const role = get().role;
    const updated = get().cases.map((c) => {
      if (c.id !== id) return c;
      const actionMap = {
        accepted: '采纳系统辅助参考',
        modified: '修改并确认辅助建议',
        ignored: '忽略系统辅助建议',
      } as const;
      return {
        ...c,
        updatedAt: nowTimestamp(),
        assist: {
          ...c.assist,
          state,
          modifiedNote: modifiedNote ?? c.assist.modifiedNote,
        },
        timeline: [
          ...c.timeline,
          {
            id: `tl-${Date.now()}`,
            timestamp: nowTimestamp(),
            actor: role === '受理员' ? '王芳' : '陈明',
            role,
            action: actionMap[state],
            detail:
              state === 'modified' && modifiedNote
                ? `人工调整意见：${modifiedNote}`
                : state === 'accepted'
                  ? `人工确认采纳建议管辖（${c.assist.suggestedDistrict}）与分类标签（${c.assist.categoryTag}）。`
                  : '人工判定按实际核查情况独立办理，已忽略系统参考建议。',
          },
        ],
      };
    });
    saveStoredCases(updated);
    set({ cases: updated });
  },

  toggleClockPause: (id, reason) => {
    const role = get().role;
    const updated = get().cases.map((c) => {
      if (c.id !== id) return c;
      const nextPaused = !c.clockPaused;
      return {
        ...c,
        clockPaused: nextPaused,
        clockPauseReason: nextPaused ? reason || '鉴定检测期间中止计时' : undefined,
        updatedAt: nowTimestamp(),
        timeline: [
          ...c.timeline,
          {
            id: `tl-${Date.now()}`,
            timestamp: nowTimestamp(),
            actor: '陈明',
            role,
            action: nextPaused ? '中止办结计时' : '恢复办结计时',
            detail: nextPaused
              ? `依据《旅游投诉处理办法》中止 60 日办结计时：${reason || '需第三方鉴定检测'}`
              : '鉴定检测完成，恢复 60 日办结倒计时。',
          },
        ],
      };
    });
    saveStoredCases(updated);
    set({ cases: updated });
  },

  addTimelineNote: (id, action, detail) => {
    const role = get().role;
    const updated = get().cases.map((c) => {
      if (c.id !== id) return c;
      return {
        ...c,
        updatedAt: nowTimestamp(),
        timeline: [
          ...c.timeline,
          {
            id: `tl-${Date.now()}`,
            timestamp: nowTimestamp(),
            actor: role === '督办领导' ? '林督办' : role === '承办员' ? '陈明' : '王芳',
            role,
            action,
            detail,
          },
        ],
      };
    });
    saveStoredCases(updated);
    set({ cases: updated });
  },

  updateMediationRefund: (id, amount) => {
    const updated = get().cases.map((c) => {
      if (c.id !== id) return c;
      return {
        ...c,
        mediation: {
          ...c.mediation,
          refundAmount: amount,
        },
      };
    });
    saveStoredCases(updated);
    set({ cases: updated });
  },
}));
