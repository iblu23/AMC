import {
    PROCEDURE_SEO_RULES,
    validateProcedureSeo,
    type ProcedureSeoValidationReport,
} from '@/features/procedures/validation/seoValidation';
import type { EvaluateProcedureIntegrationArgs, ProcedureIntegrationResult } from './types';

function fnv1aHex(str: string): string {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 0x01000193);
    }
    return (h >>> 0).toString(16).padStart(8, '0');
}

function buildReadinessFingerprint(args: {
    report: ProcedureSeoValidationReport;
    targetStatus: string | undefined;
    overridePresent: boolean;
    orchestrationStale: boolean;
}): string {
    const payload = JSON.stringify({
        canPublish: args.report.canPublish,
        score: args.report.score,
        critical: args.report.criticalBlockers.length,
        target: args.targetStatus ?? 'draft',
        override: args.overridePresent,
        orchestrationStale: args.orchestrationStale,
    });
    return fnv1aHex(payload);
}

/**
 * End-to-end integration evaluation: wires Validator output to Publishing gate rules
 * (aligned with `proceduresService` publish checks for score + critical blockers).
 */
export function evaluateProcedureIntegration(
    args: EvaluateProcedureIntegrationArgs
): ProcedureIntegrationResult {
    const report = validateProcedureSeo(args.validation);
    const target = args.validation.targetStatus ?? 'draft';
    const requiresPublishGate = target === 'published' || target === 'scheduled';
    const override = (args.seoOverrideJustification ?? '').trim();
    const hasOverride = override.length > 0;

    const modules: ProcedureIntegrationResult['modules'] = [];

    const nameOk = (args.validation.name ?? '').trim().length > 0;
    modules.push({
        module: 'editor',
        status: nameOk ? 'ok' : 'warning',
        detail: nameOk ? undefined : 'Procedure name is empty',
    });

    let aiAligned = false;
    if (args.lastOrchestrationTopicFingerprint === null) {
        modules.push({
            module: 'ai',
            status: 'skipped',
            detail: 'Orchestration not completed in this session',
        });
    } else if (args.lastOrchestrationTopicFingerprint === args.currentTopicFingerprint) {
        aiAligned = true;
        modules.push({
            module: 'ai',
            status: 'ok',
            detail: 'Topic fingerprint matches last successful run',
        });
    } else {
        modules.push({
            module: 'ai',
            status: 'warning',
            detail: 'Metadata or prompts changed since last successful orchestration',
        });
    }

    const validatorOk = report.criticalBlockers.length === 0;
    modules.push({
        module: 'validator',
        status: validatorOk ? 'ok' : 'blocked',
        detail: validatorOk
            ? `score=${report.score}`
            : `${report.criticalBlockers.length} critical issue(s)`,
    });

    const publishingBlockedReasons: string[] = [];

    if (report.criticalBlockers.length > 0) {
        publishingBlockedReasons.push('Critical SEO validation blockers');
    }

    if (requiresPublishGate && report.score < PROCEDURE_SEO_RULES.publishMinScore && !hasOverride) {
        publishingBlockedReasons.push(
            `SEO score ${report.score} below ${PROCEDURE_SEO_RULES.publishMinScore} without override`
        );
    }

    const publishingOk =
        publishingBlockedReasons.length === 0 &&
        report.criticalBlockers.length === 0 &&
        (!requiresPublishGate || report.score >= PROCEDURE_SEO_RULES.publishMinScore || hasOverride);

    modules.push({
        module: 'publishing',
        status: publishingOk ? 'ok' : 'blocked',
        detail: publishingOk ? 'Ready for target editorial status' : publishingBlockedReasons[0],
    });

    const orchestrationStale =
        args.lastOrchestrationTopicFingerprint !== null && !aiAligned;

    const endToEndReady =
        nameOk && validatorOk && publishingOk && !orchestrationStale;

    return {
        correlationId: args.correlationId,
        generatedAt: new Date().toISOString(),
        seoReport: report,
        modules,
        endToEndReady,
        publishingBlockedReasons,
        readinessFingerprint: buildReadinessFingerprint({
            report,
            targetStatus: target,
            overridePresent: hasOverride,
            orchestrationStale,
        }),
    };
}
