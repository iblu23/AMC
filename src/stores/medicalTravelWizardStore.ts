'use client';

import { create } from 'zustand';
import type { WizardState, WizardPhase } from '@/domains/medical-travel/types';
import {
    createInitialWizardState,
    getNextPhase,
    getPreviousPhase,
} from '@/domains/medical-travel/services';
import { validatePhase } from '@/domains/medical-travel/validation';

interface WizardActions {
    setPhase: (phase: WizardPhase) => void;
    nextPhase: () => boolean;
    prevPhase: () => void;
    updatePhaseData: (phase: WizardPhase, data: Record<string, unknown>) => void;
    setErrors: (errors: Record<string, string>) => void;
    clearErrors: () => void;
    setSubmitting: (submitting: boolean) => void;
    reset: () => void;
}

type WizardStore = WizardState & WizardActions;

export const useMedicalTravelWizard = create<WizardStore>((set, get) => ({
    ...createInitialWizardState(),

    setPhase: (phase) => set({ currentPhase: phase }),

    nextPhase: () => {
        const state = get();
        const phaseDataMap: Record<WizardPhase, Record<string, unknown>> = {
            'medical-assessment': state.medicalAssessment as Record<string, unknown>,
            'destination-selection': state.destination as Record<string, unknown>,
            'temporal-planning': state.temporalPlan as Record<string, unknown>,
            'mobility-mapping': state.mobilityPlan as Record<string, unknown>,
            'recovery-timeline': state.recoveryTimeline as Record<string, unknown>,
        };

        const data = phaseDataMap[state.currentPhase];
        const result = validatePhase(state.currentPhase, data);

        if (!result.valid) {
            set({ errors: result.errors });
            return false;
        }

        const next = getNextPhase(state.currentPhase);
        if (next) {
            set((s) => ({
                currentPhase: next,
                completedPhases: s.completedPhases.includes(s.currentPhase)
                    ? s.completedPhases
                    : [...s.completedPhases, s.currentPhase],
                errors: {},
            }));
            return true;
        }

        set((s) => ({
            completedPhases: s.completedPhases.includes(s.currentPhase)
                ? s.completedPhases
                : [...s.completedPhases, s.currentPhase],
        }));
        return true;
    },

    prevPhase: () => {
        const prev = getPreviousPhase(get().currentPhase);
        if (prev) set({ currentPhase: prev, errors: {} });
    },

    updatePhaseData: (phase, data) => {
        const keyMap: Record<WizardPhase, keyof WizardState> = {
            'medical-assessment': 'medicalAssessment',
            'destination-selection': 'destination',
            'temporal-planning': 'temporalPlan',
            'mobility-mapping': 'mobilityPlan',
            'recovery-timeline': 'recoveryTimeline',
        };

        const key = keyMap[phase];
        set((s) => ({
            [key]: { ...(s[key] as Record<string, unknown>), ...data },
        }));
    },

    setErrors: (errors) => set({ errors }),
    clearErrors: () => set({ errors: {} }),
    setSubmitting: (submitting) => set({ isSubmitting: submitting }),
    reset: () => set(createInitialWizardState()),
}));
