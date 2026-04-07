/**
 * GDPR Data Retention Policy — Phase 8 RISK-003 mitigation
 *
 * Enforces per-category retention windows so that integration-test logs
 * and metrics are automatically purged or anonymised within GDPR limits.
 *
 * Schedule: designed to be called once daily (e.g. from a Next.js cron
 * route or an external scheduler).
 *
 * IMPORTANT: This module performs file-system operations only on the
 * `amc-infrastructure/` artifact directory.  It does NOT touch the
 * production database; DB retention is handled separately.
 */

import fs from 'node:fs';
import path from 'node:path';

export type DeletionStrategy = 'purge' | 'anonymize' | 'archive';

export interface RetentionPolicy {
    /** Logical category label (used in logs). */
    dataCategory: string;
    /** Glob-style sub-path pattern under `artifactsRoot` to match files. */
    filePattern: RegExp;
    retentionDays: number;
    deletionStrategy: DeletionStrategy;
    /** When false the policy is registered but not enforced. */
    enforced: boolean;
}

export interface RetentionResult {
    dataCategory: string;
    filesProcessed: number;
    filesActedOn: number;
    strategy: DeletionStrategy;
    skipped: boolean;
}

export const defaultRetentionPolicies: RetentionPolicy[] = [
    {
        dataCategory: 'integration_test_logs',
        filePattern: /phase8-.*\.logs\.json$/,
        retentionDays: 90,
        deletionStrategy: 'purge',
        enforced: true,
    },
    {
        dataCategory: 'performance_metrics',
        filePattern: /phase8-.*\.metrics\.(json|csv)$/,
        retentionDays: 180,
        deletionStrategy: 'anonymize',
        enforced: true,
    },
    {
        dataCategory: 'approval_reports',
        filePattern: /phase8-.*\.final_report\.(md|json)$/,
        retentionDays: 365,
        deletionStrategy: 'archive',
        enforced: true,
    },
];

/**
 * Enforce all active retention policies against `artifactsRoot`.
 *
 * @returns A summary of what was processed / acted upon.
 */
export async function enforceRetentionPolicies(
    artifactsRoot: string,
    policies: RetentionPolicy[] = defaultRetentionPolicies
): Promise<RetentionResult[]> {
    const results: RetentionResult[] = [];

    for (const policy of policies) {
        if (!policy.enforced) {
            results.push({
                dataCategory: policy.dataCategory,
                filesProcessed: 0,
                filesActedOn: 0,
                strategy: policy.deletionStrategy,
                skipped: true,
            });
            continue;
        }

        const cutoffMs = Date.now() - policy.retentionDays * 24 * 60 * 60 * 1_000;
        const files = listMatchingFiles(artifactsRoot, policy.filePattern);

        let actedOn = 0;
        for (const filePath of files) {
            const { mtimeMs } = fs.statSync(filePath);
            if (mtimeMs < cutoffMs) {
                await applyStrategy(filePath, policy.deletionStrategy, artifactsRoot);
                actedOn++;
            }
        }

        results.push({
            dataCategory: policy.dataCategory,
            filesProcessed: files.length,
            filesActedOn: actedOn,
            strategy: policy.deletionStrategy,
            skipped: false,
        });
    }

    return results;
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

function listMatchingFiles(root: string, pattern: RegExp): string[] {
    if (!fs.existsSync(root)) return [];

    return fs
        .readdirSync(root, { withFileTypes: true })
        .filter((d) => d.isFile() && pattern.test(d.name))
        .map((d) => path.join(root, d.name));
}

async function applyStrategy(
    filePath: string,
    strategy: DeletionStrategy,
    artifactsRoot: string
): Promise<void> {
    switch (strategy) {
        case 'purge':
            fs.unlinkSync(filePath);
            break;

        case 'anonymize':
            anonymizeJsonFile(filePath);
            break;

        case 'archive': {
            const archiveDir = path.join(artifactsRoot, 'archive');
            fs.mkdirSync(archiveDir, { recursive: true });
            fs.renameSync(filePath, path.join(archiveDir, path.basename(filePath)));
            break;
        }
    }
}

/** Strip known PII fields from a JSON metrics file in-place. */
function anonymizeJsonFile(filePath: string): void {
    if (!filePath.endsWith('.json')) return;

    try {
        const raw = fs.readFileSync(filePath, 'utf-8');
        const data: unknown = JSON.parse(raw);
        const cleaned = redactPii(data);
        fs.writeFileSync(filePath, JSON.stringify(cleaned, null, 2), 'utf-8');
    } catch {
        // If the file is not valid JSON skip silently — it may be a partial write.
    }
}

const PII_KEYS = new Set([
    'email',
    'phone',
    'ip',
    'user_id',
    'session_id',
    'trace_id',
    'correlation_id',
]);

function redactPii(value: unknown): unknown {
    if (Array.isArray(value)) {
        return value.map(redactPii);
    }
    if (value !== null && typeof value === 'object') {
        const out: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
            out[k] = PII_KEYS.has(k.toLowerCase()) ? '[REDACTED]' : redactPii(v);
        }
        return out;
    }
    return value;
}
