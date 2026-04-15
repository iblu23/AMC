/**
 * Phase 12 — Procedure manager system integration (Editor → AI → Validator → Publishing).
 * Module boundaries are logical; all steps run in-process in the editor or via REST readiness checks.
 */

import type {
    ProcedureSeoValidationInput,
    ProcedureSeoValidationReport,
} from '@/features/procedures/validation/seoValidation';

export type IntegrationModuleId = 'editor' | 'ai' | 'validator' | 'publishing';

export type IntegrationModuleStatus = 'ok' | 'warning' | 'blocked' | 'skipped';

export interface IntegrationModuleSignal {
    module: IntegrationModuleId;
    status: IntegrationModuleStatus;
    /** Safe, non-PII diagnostic */
    detail?: string;
}

export interface ProcedureIntegrationResult {
    correlationId: string;
    generatedAt: string;
    seoReport: ProcedureSeoValidationReport;
    modules: IntegrationModuleSignal[];
    /** True when publishing gate passes for the selected editorial target (validator + score/override). */
    endToEndReady: boolean;
    publishingBlockedReasons: string[];
    /** Stable hash for idempotent readiness comparisons (no PII). */
    readinessFingerprint: string;
}

export interface EvaluateProcedureIntegrationArgs {
    correlationId: string;
    validation: ProcedureSeoValidationInput;
    seoOverrideJustification?: string | null;
    /** Topic-level fingerprint after last successful orchestration (null = never completed). */
    lastOrchestrationTopicFingerprint: string | null;
    /** Current topic fingerprint — must match orchestration for "fresh" AI signal. */
    currentTopicFingerprint: string;
}
