'use client';

import { create } from 'zustand';
import type { FinancialSnapshot, FinancialLoadingState } from '@/domains/medical-travel/types';
import { calculateFinancialSnapshot } from '@/domains/medical-travel/services/FinancialServices';

interface FinancialStoreActions {
    calculate: (homeCountry: string, procedureType: string) => Promise<void>;
    setContingencyRate: (rate: number) => void;
    clear: () => void;
}

interface FinancialStoreState {
    snapshot: FinancialSnapshot | null;
    loadingState: FinancialLoadingState;
    error: string | null;
    lastFetchedAt: string | null;
    contingencyRate: number;
}

type FinancialStore = FinancialStoreState & FinancialStoreActions;

const DEFAULT_CONTINGENCY_RATE = 0.175;

let activeAbort: AbortController | null = null;

export const useFinancialStore = create<FinancialStore>((set, get) => ({
    snapshot: null,
    loadingState: 'idle',
    error: null,
    lastFetchedAt: null,
    contingencyRate: DEFAULT_CONTINGENCY_RATE,

    calculate: async (homeCountry: string, procedureType: string) => {
        if (activeAbort) activeAbort.abort();
        activeAbort = new AbortController();
        const { signal } = activeAbort;

        set({ loadingState: 'loading', error: null });

        try {
            const snapshot = await calculateFinancialSnapshot({
                homeCountry,
                procedureType,
                contingencyRate: get().contingencyRate,
                signal,
            });

            if (!signal.aborted) {
                set({
                    snapshot,
                    loadingState: 'success',
                    lastFetchedAt: new Date().toISOString(),
                });
            }
        } catch (err) {
            if (!signal.aborted) {
                const message = err instanceof Error ? err.message : 'Financial calculation failed';
                set({ loadingState: 'error', error: message });
            }
        } finally {
            if (activeAbort?.signal === signal) activeAbort = null;
        }
    },

    setContingencyRate: (rate: number) => {
        const clamped = Math.max(0, Math.min(0.5, rate));
        set({ contingencyRate: clamped });
    },

    clear: () => {
        if (activeAbort) activeAbort.abort();
        activeAbort = null;
        set({
            snapshot: null,
            loadingState: 'idle',
            error: null,
            lastFetchedAt: null,
            contingencyRate: DEFAULT_CONTINGENCY_RATE,
        });
    },
}));
