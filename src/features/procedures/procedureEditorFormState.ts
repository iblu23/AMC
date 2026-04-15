/**
 * Canonical procedure editor "core form" shape used by {@link ProcedureEditor}.
 * All external merges (localStorage drafts, API payloads, orchestration snapshots)
 * should pass through {@link normalizeProcedureEditorFormData} so runtime state is
 * always complete and string fields are safe to `.trim()`.
 */
export type ProcedureEditorFormData = {
    name: string;
    h1: string;
    category: string;
    subcategory: string;
    description: string;
    requirements: string;
    preparations: string;
    contraindications: string;
    adverse_events: string;
    duration_minutes: number;
    staff_ids: number[];
    is_active: boolean;
    is_featured: boolean;
};

export const EMPTY_PROCEDURE_EDITOR_FORM_DATA: ProcedureEditorFormData = {
    name: '',
    h1: '',
    category: '',
    subcategory: '',
    description: '',
    requirements: '',
    preparations: '',
    contraindications: '',
    adverse_events: '',
    duration_minutes: 60,
    staff_ids: [],
    is_active: true,
    is_featured: false,
};

function asString(v: unknown): string {
    if (typeof v === 'string') return v;
    if (v == null) return '';
    return String(v);
}

function asFiniteInt(v: unknown, fallback: number): number {
    if (typeof v === 'number' && Number.isFinite(v)) return Math.trunc(v);
    if (typeof v === 'string' && v.trim() !== '') {
        const n = parseInt(v, 10);
        if (Number.isFinite(n)) return n;
    }
    return fallback;
}

function asStaffIds(v: unknown): number[] {
    if (!Array.isArray(v)) return [];
    const out: number[] = [];
    for (const item of v) {
        if (typeof item === 'number' && Number.isFinite(item)) {
            out.push(Math.trunc(item));
        }
    }
    return out;
}

function asBoolean(v: unknown, fallback: boolean): boolean {
    if (typeof v === 'boolean') return v;
    if (v === 1 || v === '1' || v === 'true') return true;
    if (v === 0 || v === '0' || v === 'false') return false;
    return fallback;
}

/** Treatment fields that mirror legacy `procedures` row columns on save (single editorial source). */
export type ProcedureTreatmentMirrorInput = {
    about_procedure: string;
    preparation_for_procedure: string;
    contraindications: string;
    possible_complications: string;
};

/**
 * Parses minutes from patient-facing duration text (first integer wins), else {@link fallbackMinutes}.
 * Matches save logic in {@link ProcedureEditor} handleSubmit.
 */
export function parseDurationMinutesFromTreatmentText(
    durationText: string,
    fallbackMinutes: number
): number {
    const m = durationText.match(/\d+/);
    if (m) return parseInt(m[0], 10);
    return asFiniteInt(
        fallbackMinutes,
        EMPTY_PROCEDURE_EDITOR_FORM_DATA.duration_minutes
    );
}

/**
 * Fills legacy procedure list columns from the canonical treatment copy so drafts and API payloads stay aligned.
 */
export function mergeProcedureMirrorFromTreatment(
    form: ProcedureEditorFormData,
    treatment: ProcedureTreatmentMirrorInput,
    durationText: string
): ProcedureEditorFormData {
    const minutes = parseDurationMinutesFromTreatmentText(durationText, form.duration_minutes);
    return {
        ...form,
        description: treatment.about_procedure,
        requirements: treatment.preparation_for_procedure,
        preparations: treatment.preparation_for_procedure,
        contraindications: treatment.contraindications,
        adverse_events: treatment.possible_complications,
        duration_minutes: minutes,
    };
}

export function normalizeProcedureEditorFormData(
    input: Partial<ProcedureEditorFormData> | Record<string, unknown> | null | undefined
): ProcedureEditorFormData {
    if (!input || typeof input !== 'object') {
        return {
            ...EMPTY_PROCEDURE_EDITOR_FORM_DATA,
            staff_ids: [],
        };
    }
    const o = input as Record<string, unknown>;
    return {
        name: asString(o.name),
        h1: asString(o.h1),
        category: asString(o.category),
        subcategory: asString(o.subcategory),
        description: asString(o.description),
        requirements: asString(o.requirements),
        preparations: asString(o.preparations),
        contraindications: asString(o.contraindications),
        adverse_events: asString(o.adverse_events),
        duration_minutes: asFiniteInt(
            o.duration_minutes,
            EMPTY_PROCEDURE_EDITOR_FORM_DATA.duration_minutes
        ),
        staff_ids: asStaffIds(o.staff_ids),
        is_active: asBoolean(o.is_active, EMPTY_PROCEDURE_EDITOR_FORM_DATA.is_active),
        is_featured: asBoolean(o.is_featured, EMPTY_PROCEDURE_EDITOR_FORM_DATA.is_featured),
    };
}
