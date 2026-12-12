import { create } from 'zustand';
import type {
  AiAssist,
  CaseStatus,
  EnterpriseCase,
  InboxNavKey,
  SubmitResponsePayload,
} from '../types/enterprise';
import { ENTERPRISE_PERSPECTIVE_ALL } from '../services/mockCases';
import {
  decideAiAssist,
  fetchEnterpriseCases,
  resetEnterpriseDemoData,
  submitEnterpriseResponse,
  terminateNegotiation,
} from '../services/enterpriseService';

interface EnterpriseStoreState {
  cases: EnterpriseCase[];
  merchants: string[];
  selectedMerchant: string;
  loading: boolean;
  initialized: boolean;
  error: string | null;
  activeNav: InboxNavKey;
  statusFilter: 'all' | CaseStatus;
  searchQuery: string;
  loadCases: (merchantOverride?: string) => Promise<void>;
  setSelectedMerchant: (merchant: string) => void;
  setActiveNav: (nav: InboxNavKey) => void;
  setStatusFilter: (status: 'all' | CaseStatus) => void;
  setSearchQuery: (query: string) => void;
  submitResponse: (token: string, payload: SubmitResponsePayload) => Promise<EnterpriseCase>;
  terminateCase: (token: string, reason: string) => Promise<EnterpriseCase>;
  decideAi: (
    token: string,
    decision: 'accepted' | 'modified' | 'ignored',
    note?: string,
  ) => Promise<AiAssist | null>;
  resetDemo: () => Promise<void>;
}

export const useEnterpriseStore = create<EnterpriseStoreState>((set, get) => ({
  cases: [],
  merchants: [],
  selectedMerchant: ENTERPRISE_PERSPECTIVE_ALL,
  loading: false,
  initialized: false,
  error: null,
  activeNav: 'all',
  statusFilter: 'all',
  searchQuery: '',

  loadCases: async (merchantOverride?: string) => {
    const merchant = merchantOverride ?? get().selectedMerchant;
    set({ loading: true, error: null });
    try {
      const res = await fetchEnterpriseCases(merchant);
      set({
        cases: res.cases,
        merchants: res.merchants,
        loading: false,
        initialized: true,
      });
    } catch (err) {
      set({
        loading: false,
        initialized: true,
        error: err instanceof Error ? err.message : '加载协商工单失败',
      });
    }
  },

  setSelectedMerchant: (selectedMerchant) => {
    set({ selectedMerchant });
    void get().loadCases(selectedMerchant);
  },

  setActiveNav: (activeNav) => set({ activeNav }),
  setStatusFilter: (statusFilter) => set({ statusFilter }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),

  submitResponse: async (token, payload) => {
    const updatedCase = await submitEnterpriseResponse(token, payload);
    set((state) => ({
      cases: state.cases.map((item) => (item.id === updatedCase.id ? updatedCase : item)),
    }));
    return updatedCase;
  },

  terminateCase: async (token, reason) => {
    const updatedCase = await terminateNegotiation(token, reason);
    set((state) => ({
      cases: state.cases.map((item) => (item.id === updatedCase.id ? updatedCase : item)),
    }));
    return updatedCase;
  },

  decideAi: async (token, decision, note) => {
    const updatedAi = await decideAiAssist(token, decision, note);
    if (updatedAi) {
      set((state) => ({
        cases: state.cases.map((item) =>
          item.token === token || `demo-${item.id}` === token
            ? { ...item, aiAssist: updatedAi }
            : item,
        ),
      }));
    }
    return updatedAi;
  },

  resetDemo: async () => {
    set({ loading: true, error: null });
    try {
      const res = await resetEnterpriseDemoData();
      set({
        cases: res.cases,
        merchants: res.merchants,
        selectedMerchant: ENTERPRISE_PERSPECTIVE_ALL,
        loading: false,
        initialized: true,
        activeNav: 'all',
        statusFilter: 'all',
        searchQuery: '',
      });
    } catch (err) {
      set({
        loading: false,
        error: err instanceof Error ? err.message : '重置演示数据失败',
      });
    }
  },
}));
