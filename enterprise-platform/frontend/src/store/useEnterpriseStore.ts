import { create } from 'zustand';
import type {
  CaseStatus,
  EnterpriseCase,
  InboxNavKey,
  SubmitResponsePayload,
} from '../types/enterprise';
import {
  fetchEnterpriseCases,
  resetEnterpriseDemoData,
  submitEnterpriseResponse,
} from '../services/enterpriseService';

interface EnterpriseStoreState {
  cases: EnterpriseCase[];
  loading: boolean;
  initialized: boolean;
  error: string | null;
  activeNav: InboxNavKey;
  statusFilter: 'all' | CaseStatus;
  searchQuery: string;
  loadCases: () => Promise<void>;
  setActiveNav: (nav: InboxNavKey) => void;
  setStatusFilter: (status: 'all' | CaseStatus) => void;
  setSearchQuery: (query: string) => void;
  submitResponse: (token: string, payload: SubmitResponsePayload) => Promise<EnterpriseCase>;
  resetDemo: () => Promise<void>;
}

export const useEnterpriseStore = create<EnterpriseStoreState>((set) => ({
  cases: [],
  loading: false,
  initialized: false,
  error: null,
  activeNav: 'all',
  statusFilter: 'all',
  searchQuery: '',

  loadCases: async () => {
    set({ loading: true, error: null });
    try {
      const cases = await fetchEnterpriseCases();
      set({ cases, loading: false, initialized: true });
    } catch (err) {
      set({
        loading: false,
        initialized: true,
        error: err instanceof Error ? err.message : '加载工单列表失败',
      });
    }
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

  resetDemo: async () => {
    set({ loading: true, error: null });
    try {
      const cases = await resetEnterpriseDemoData();
      set({
        cases,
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
