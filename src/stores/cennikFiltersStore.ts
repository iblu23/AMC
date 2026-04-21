'use client';

import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';

export interface CennikFiltersState {
    searchQuery: string;
    selectedDoctorId: number | null;
    selectedCategoryKey: string | null;
    selectedSubcategoryKey: string | null;
}

interface CennikFiltersActions {
    setSearchQuery: (next: string) => void;
    setSelectedDoctorId: (next: number | null) => void;
    setSelectedCategoryKey: (next: string | null) => void;
    setSelectedSubcategoryKey: (next: string | null) => void;
    clearFilters: () => void;
}

export type CennikFiltersStore = CennikFiltersState & CennikFiltersActions;

const initialState: CennikFiltersState = {
    searchQuery: '',
    selectedDoctorId: null,
    selectedCategoryKey: null,
    selectedSubcategoryKey: null,
};

export const useCennikFiltersStore = create<CennikFiltersStore>()(
    subscribeWithSelector((set) => ({
        ...initialState,
        setSearchQuery: (next) => set({ searchQuery: next }),
        setSelectedDoctorId: (next) => set({ selectedDoctorId: next }),
        setSelectedCategoryKey: (next) =>
            set({ selectedCategoryKey: next, selectedSubcategoryKey: null }),
        setSelectedSubcategoryKey: (next) => set({ selectedSubcategoryKey: next }),
        clearFilters: () => set(initialState),
    }))
);

export const cennikFiltersSelectors = {
    searchQuery: (state: CennikFiltersStore) => state.searchQuery,
    selectedDoctorId: (state: CennikFiltersStore) => state.selectedDoctorId,
    selectedCategoryKey: (state: CennikFiltersStore) => state.selectedCategoryKey,
    selectedSubcategoryKey: (state: CennikFiltersStore) => state.selectedSubcategoryKey,
    setSearchQuery: (state: CennikFiltersStore) => state.setSearchQuery,
    setSelectedDoctorId: (state: CennikFiltersStore) => state.setSelectedDoctorId,
    setSelectedCategoryKey: (state: CennikFiltersStore) => state.setSelectedCategoryKey,
    setSelectedSubcategoryKey: (state: CennikFiltersStore) => state.setSelectedSubcategoryKey,
    clearFilters: (state: CennikFiltersStore) => state.clearFilters,
};
