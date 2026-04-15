/**
 * Phase 10 — AI behavior orchestration: field identifiers and pipeline contracts.
 * Keep IDs stable — they are used in dependency tracking, telemetry, and audit logs.
 */

export type ProcedureOrchestrationLocale = 'pl' | 'en' | 'de';

/** Logical fields the editor can track for staleness and regeneration. */
export type ProcedureOrchestrationFieldId =
    | 'procedure_name'
    | 'h1'
    | 'slug'
    | 'seo_title'
    | 'seo_description'
    | 'seo_keywords'
    | 'structured_sections'
    | 'faq_modules'
    | 'schema_markup'
    | 'treatment_body_mirror';

export type PipelineStepId =
    | 'phase3-fields'
    | 'phase4-all'
    | 'phase5-faq-section'
    | 'phase6-structured-data';

export interface PipelineStepResult {
    id: PipelineStepId;
    ok: boolean;
    durationMs: number;
    errorMessage?: string;
    /** Safe metadata only — no raw user content. */
    detail?: string;
}

export interface ProcedureAiOrchestrationPrefs {
    /** Inline suggestions while typing (local, fast). */
    suggestionsEnabled: boolean;
    /** Conservative = fewer keyword hints, no slash-command expansions. */
    suggestionMode: 'full' | 'conservative';
    /** Run Phase 6 (structured data) at end of Generate All when HF is available. */
    includeStructuredDataInPipeline: boolean;
}

export const DEFAULT_PROCEDURE_AI_ORCHESTRATION_PREFS: ProcedureAiOrchestrationPrefs = {
    suggestionsEnabled: true,
    suggestionMode: 'full',
    includeStructuredDataInPipeline: true,
};

export interface SafeAuditEvent {
    ts: string;
    kind:
        | 'orchestration_start'
        | 'orchestration_step'
        | 'orchestration_complete'
        | 'orchestration_abort'
        | 'orchestration_error'
        | 'rollback'
        | 'stale_hint'
        | 'regenerate_dependents'
        | 'suggestion_interaction';
    /** First 16 hex chars of context fingerprint — correlates runs without storing content. */
    fingerprintPrefix: string;
    locale: ProcedureOrchestrationLocale;
    /** Field or step identifiers only. */
    fields?: ProcedureOrchestrationFieldId[];
    step?: PipelineStepId;
}

export interface TypingSuggestion {
    id: string;
    label: string;
    /** Insert value (may be empty for informational hints). */
    value: string;
    kind: 'keyword' | 'slug' | 'command' | 'hint';
}
