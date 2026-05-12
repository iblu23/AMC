import { describe, expect, it } from 'vitest';

import { resolveClinicContextIntent } from '../contextProvider';

describe('resolveClinicContextIntent', () => {
    it('detects natural-language doctor assignment questions in English', () => {
        const intent = resolveClinicContextIntent('Which doctor in AMC does breast augmentation?');

        expect(intent.hasDetailedProcedureIntent).toBe(true);
        expect(intent.hasDoctorAssignmentIntent).toBe(true);
        expect(intent.hasDoctorPricingIntent).toBe(false);
        expect(intent.shouldFetchDoctorPricing).toBe(true);
        expect(intent.shouldFetchPriceCatalog).toBe(true);
    });

    it('detects plural surgeon phrasing for procedure lookups', () => {
        const intent = resolveClinicContextIntent('Which surgeons perform rhinoplasty at AMC?');

        expect(intent.hasDetailedProcedureIntent).toBe(true);
        expect(intent.hasDoctorAssignmentIntent).toBe(true);
    });

    it('keeps doctor pricing intent separate from assignment-only questions', () => {
        const intent = resolveClinicContextIntent('How much with Dr Kowalska for liposuction?');

        expect(intent.hasDoctorPricingIntent).toBe(true);
        expect(intent.shouldFetchDoctorPricing).toBe(true);
        expect(intent.hasDoctorAssignmentIntent).toBe(true);
        expect(intent.shouldFetchPriceCatalog).toBe(true);
    });

    it('normalizes Polish diacritics for doctor assignment phrasing', () => {
        const intent = resolveClinicContextIntent('Który lekarz wykonuje powiększanie biustu?');

        expect(intent.hasDetailedProcedureIntent).toBe(true);
        expect(intent.hasDoctorAssignmentIntent).toBe(true);
    });

    it('does not pull doctor assignments for generic clinic info questions', () => {
        const intent = resolveClinicContextIntent('What is the clinic address in Szczecin?');

        expect(intent.hasDoctorAssignmentIntent).toBe(false);
        expect(intent.shouldFetchDoctorPricing).toBe(false);
        expect(intent.needsClinicInfo).toBe(true);
    });
});
