import fs from 'node:fs';
import path from 'node:path';

import { NextRequest } from 'next/server';

import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-command-center/cwv-budgets';

interface LhrAssertionResult {
    auditId?: string;
    auditTitle?: string;
    name?: string;
    expected?: number;
    actual?: number;
    values?: number[];
    operator?: string;
    passed?: boolean;
    level?: string;
    url?: string;
}

interface CwvBudgetThresholds {
    lcpMs: number;
    inpMs: number;
    cls: number;
    fcpMs: number;
    tbtMs: number;
    ttfbMs: number | null;
}

interface CwvBudgetActual {
    auditId: string;
    auditTitle: string;
    expected: number;
    actual: number;
    passed: boolean;
    level: string;
    url: string;
}

function readLhrcBudgets(): CwvBudgetThresholds | null {
    const lhrcPath = path.join(process.cwd(), 'lighthouserc.json');
    if (!fs.existsSync(lhrcPath)) return null;
    try {
        const raw = JSON.parse(fs.readFileSync(lhrcPath, 'utf8')) as {
            ci?: { assert?: { assertions?: Record<string, [string, { maxNumericValue?: number; minScore?: number }]> } };
        };
        const a = raw?.ci?.assert?.assertions ?? {};
        return {
            lcpMs: (a['largest-contentful-paint']?.[1]?.maxNumericValue) ?? 2000,
            inpMs: (a['interaction-to-next-paint']?.[1]?.maxNumericValue) ?? 150,
            cls: (a['cumulative-layout-shift']?.[1]?.maxNumericValue) ?? 0.05,
            fcpMs: (a['first-contentful-paint']?.[1]?.maxNumericValue) ?? 1200,
            tbtMs: (a['total-blocking-time']?.[1]?.maxNumericValue) ?? 150,
            ttfbMs: (a['server-response-time']?.[1]?.maxNumericValue) ?? null,
        };
    } catch {
        return null;
    }
}

function readLastAssertionResults(): CwvBudgetActual[] {
    const resultsPath = path.join(process.cwd(), '.lighthouseci', 'assertion-results.json');
    if (!fs.existsSync(resultsPath)) return [];
    try {
        const raw = JSON.parse(fs.readFileSync(resultsPath, 'utf8')) as LhrAssertionResult[];
        if (!Array.isArray(raw)) return [];
        const CWV_AUDIT_IDS = new Set([
            'largest-contentful-paint',
            'interaction-to-next-paint',
            'cumulative-layout-shift',
            'first-contentful-paint',
            'total-blocking-time',
            'server-response-time',
        ]);
        return raw
            .filter((r) => r.auditId && CWV_AUDIT_IDS.has(r.auditId))
            .map((r) => ({
                auditId: r.auditId ?? '',
                auditTitle: r.auditTitle ?? r.auditId ?? '',
                expected: r.expected ?? 0,
                actual: r.actual ?? 0,
                passed: r.passed ?? false,
                level: r.level ?? 'error',
                url: r.url ?? '',
            }));
    } catch {
        return [];
    }
}

async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    try {
        const budgets = readLhrcBudgets();
        const lastRun = readLastAssertionResults();

        return success({
            budgets,
            lastRun,
            hasLastRun: lastRun.length > 0,
            fetchedAt: new Date().toISOString(),
        });
    } catch (e) {
        log.error('Failed to read CWV budgets', { route: ROUTE, error: e });
        return error('Failed to read CWV budgets', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: ROUTE });
