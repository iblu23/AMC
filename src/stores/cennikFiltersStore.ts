'use client';

import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';

export interface CennikFiltersState {
    searchQuery: string;
    selectedDoctorId: number | null;
}

interface CennikFiltersActions {
    setSearchQuery: (next: string) => void;
    setSelectedDoctorId: (next: number | null) => void;
    clearFilters: () => void;
}

export type CennikFiltersStore = CennikFiltersState & CennikFiltersActions;

const initialState: CennikFiltersState = {
    searchQuery: '',
    selectedDoctorId: null,
};

export const useCennikFiltersStore = create<CennikFiltersStore>()(
    subscribeWithSelector((set) => ({
        ...initialState,
        setSearchQuery: (next) => set({ searchQuery: next }),
        setSelectedDoctorId: (next) => set({ selectedDoctorId: next }),
        clearFilters: () => set(initialState),
    }))
);

export const cennikFiltersSelectors = {
    searchQuery: (state: CennikFiltersStore) => state.searchQuery,
    selectedDoctorId: (state: CennikFiltersStore) => state.selectedDoctorId,
    setSearchQuery: (state: CennikFiltersStore) => state.setSearchQuery,
    setSelectedDoctorId: (state: CennikFiltersStore) => state.setSelectedDoctorId,
    clearFilters: (state: CennikFiltersStore) => state.clearFilters,
};
