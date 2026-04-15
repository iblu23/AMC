import { describe, expect, it } from 'vitest';
import {
    EMPTY_PROCEDURE_EDITOR_FORM_DATA,
    mergeProcedureMirrorFromTreatment,
    normalizeProcedureEditorFormData,
    parseDurationMinutesFromTreatmentText,
} from '@/features/procedures/procedureEditorFormState';

describe('procedureEditorFormState', () => {
    it('returns defaults for null/undefined/non-object', () => {
        expect(normalizeProcedureEditorFormData(undefined)).toEqual({
            ...EMPTY_PROCEDURE_EDITOR_FORM_DATA,
            staff_ids: [],
        });
        expect(normalizeProcedureEditorFormData(null)).toEqual({
            ...EMPTY_PROCEDURE_EDITOR_FORM_DATA,
            staff_ids: [],
        });
        expect(normalizeProcedureEditorFormData(42 as unknown as Record<string, unknown>)).toEqual({
            ...EMPTY_PROCEDURE_EDITOR_FORM_DATA,
            staff_ids: [],
        });
    });

    it('fills missing keys from partial drafts (e.g. localStorage without h1)', () => {
        const out = normalizeProcedureEditorFormData({ name: 'Lip lift' });
        expect(out.h1).toBe('');
        expect(out.name).toBe('Lip lift');
        expect(out.duration_minutes).toBe(60);
        expect(out.staff_ids).toEqual([]);
        expect(out.is_active).toBe(true);
    });

    it('coerces staff_ids and drops invalid entries', () => {
        expect(
            normalizeProcedureEditorFormData({
                staff_ids: [1, 2.7, NaN, 'x', null, 3] as unknown as number[],
            }).staff_ids
        ).toEqual([1, 2, 3]);
    });

    it('normalizes booleans from loose JSON', () => {
        expect(normalizeProcedureEditorFormData({ is_active: 'true' as unknown as boolean }).is_active).toBe(
            true
        );
        expect(normalizeProcedureEditorFormData({ is_featured: 0 as unknown as boolean }).is_featured).toBe(
            false
        );
    });

    it('parses duration minutes from text or falls back', () => {
        expect(parseDurationMinutesFromTreatmentText('około 60-90 minut', 45)).toBe(60);
        expect(parseDurationMinutesFromTreatmentText('bez liczb', 120)).toBe(120);
    });

    it('merges treatment mirror into legacy procedure fields', () => {
        const base = normalizeProcedureEditorFormData({ name: 'X', duration_minutes: 90 });
        const merged = mergeProcedureMirrorFromTreatment(
            base,
            {
                about_procedure: 'About',
                preparation_for_procedure: 'Prep',
                contraindications: 'Contra',
                possible_complications: 'Comp',
            },
            '45 min'
        );
        expect(merged.description).toBe('About');
        expect(merged.requirements).toBe('Prep');
        expect(merged.preparations).toBe('Prep');
        expect(merged.contraindications).toBe('Contra');
        expect(merged.adverse_events).toBe('Comp');
        expect(merged.duration_minutes).toBe(45);
    });
});
