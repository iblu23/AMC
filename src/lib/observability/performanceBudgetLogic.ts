export type BudgetStatus = 'pass' | 'warn' | 'near' | 'fail';

export interface BaselineMetric {
    avg: number;
    p75: number;
}

export interface BaselineFile {
    LCP: BaselineMetric;
    INP: BaselineMetric;
    CLS: BaselineMetric;
    FCP: BaselineMetric;
    TTFB: BaselineMetric;
}

export interface CiBundleMetrics {
    firstLoadKB: number;
    totalClientKB: number;
    maxChunkKB: number;
}

export interface CiVitalsMetrics {
    lcpMs: number;
    inpMs: number;
    cls: number;
    ttfbMs: number;
    fcpMs?: number;
    tbtMs?: number;
}

export interface CiRunPoint {
    timestamp: string;
    bundle: CiBundleMetrics;
    vitals: CiVitalsMetrics;
    status?: 'pass' | 'fail' | 'error' | 'skipped';
}

export interface LatestCiReport {
    summary?: {
        status?: 'pass' | 'fail' | 'error' | 'skipped';
    };
    metadata?: {
        generatedAt?: string;
        mode?: 'ci' | 'local';
    };
    latest: {
        bundle: CiBundleMetrics;
        vitals: CiVitalsMetrics;
    };
    history: CiRunPoint[];
}

export interface BudgetComparison {
    bundle: {
        firstLoad: BudgetStatus;
        totalClient: BudgetStatus;
        maxChunk: BudgetStatus;
    };
    vitals: {
        lcp: BudgetStatus;
        inp: BudgetStatus;
        cls: BudgetStatus;
        ttfb: BudgetStatus;
    };
    overall: 'pass' | 'fail';
    regressions: string[];
    violations: string[];
}

export const BUNDLE_BUDGETS = {
    firstLoadMaxKB: 300,
    maxSingleChunkKB: 230,
    totalClientJSMaxKB: 700,
} as const;

/**
 * Target thresholds — aspirational "green" zone.
 * Values between TARGET and ACCEPTABLE produce a 'near' status (warn).
 */
export const WEB_VITAL_TARGETS = {
    lcpMs: 2000,
    inpMs: 150,
    cls: 0.05,
    ttfbMs: 800,
    fcpMs: 1200,
    tbtMs: 150,
} as const;

/**
 * Acceptable maximums — hard-fail gate.
 * Exceeding these values produces 'fail' status.
 */
export const WEB_VITAL_BUDGETS = {
    lcpMs: 2200,
    inpMs: 200,
    cls: 0.1,
    ttfbMs: 800,
    fcpMs: 1500,
    tbtMs: 300,
} as const;

const CI_OVERFLOW_TOLERANCE = 0;

export const ROUTE_LCP_BUDGETS: Record<string, number> = {
    '/': 1400,
    '/services': 1800,
    '/contact': 1800,
    '/konsultacja': 1800,
};

function asNumber(value: unknown): number {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
}

export function normalizeBaseline(value: unknown): BaselineFile {
    const raw = (value || {}) as Partial<BaselineFile> & Record<string, unknown>;
    const fallback = (n: number) => ({ avg: n, p75: n });

    // Support legacy webVitals.* format produced by perf-check.mjs
    const wv = raw.webVitals as Record<string, unknown> | undefined;
    const legacyLcp = wv ? asNumber(wv.lcpMs) : 0;
    const legacyInp = wv ? asNumber(wv.inpMs ?? wv.fidMs) : 0;
    const legacyCls = wv ? asNumber(wv.cls) : 0;
    const legacyFcp = wv ? asNumber(wv.fcpMs) : 0;
    const legacyTtfb = wv ? asNumber(wv.ttfbMs) : 0;

    return {
        LCP: raw.LCP
            ? { avg: asNumber(raw.LCP.avg), p75: asNumber(raw.LCP.p75) }
            : legacyLcp > 0
              ? fallback(legacyLcp)
              : fallback(2000),
        INP: raw.INP
            ? { avg: asNumber(raw.INP.avg), p75: asNumber(raw.INP.p75) }
            : legacyInp > 0
              ? fallback(legacyInp)
              : fallback(150),
        CLS: raw.CLS
            ? { avg: asNumber(raw.CLS.avg), p75: asNumber(raw.CLS.p75) }
            : legacyCls > 0
              ? fallback(legacyCls)
              : fallback(0.05),
        FCP: raw.FCP
            ? { avg: asNumber(raw.FCP.avg), p75: asNumber(raw.FCP.p75) }
            : legacyFcp > 0
              ? fallback(legacyFcp)
              : fallback(1200),
        TTFB: raw.TTFB
            ? { avg: asNumber(raw.TTFB.avg), p75: asNumber(raw.TTFB.p75) }
            : legacyTtfb > 0
              ? fallback(legacyTtfb)
              : fallback(800),
    };
}

export function normalizeLatestCiReport(value: unknown): LatestCiReport {
    const raw = (value || {}) as Partial<LatestCiReport> & Record<string, unknown>;
    const latestBlock = (raw.latest || {}) as Record<string, unknown>;

    const latestBundleRaw = (latestBlock.bundle || raw.bundle || {}) as Record<string, unknown>;
    const latestVitalsRaw = (latestBlock.vitals || raw.vitals || {}) as Record<string, unknown>;

    const historyRaw = Array.isArray(raw.history) ? (raw.history as unknown[]) : [];

    return {
        summary: raw.summary,
        metadata: raw.metadata,
        latest: {
            bundle: {
                firstLoadKB: asNumber(latestBundleRaw.firstLoadKB),
                totalClientKB: asNumber(latestBundleRaw.totalClientKB),
                maxChunkKB: asNumber(latestBundleRaw.maxChunkKB),
            },
            vitals: {
                lcpMs: asNumber(latestVitalsRaw.lcpMs),
                inpMs: asNumber(latestVitalsRaw.inpMs),
                cls: asNumber(latestVitalsRaw.cls),
                ttfbMs: asNumber(latestVitalsRaw.ttfbMs),
                fcpMs: asNumber(latestVitalsRaw.fcpMs),
            },
        },
        history: historyRaw.map((item) => {
            const run = item as Record<string, unknown>;
            const bundleRaw = (run.bundle || {}) as Record<string, unknown>;
            const vitalsRaw = (run.vitals || {}) as Record<string, unknown>;

            return {
                timestamp: String(run.timestamp || ''),
                status: (run.status as CiRunPoint['status']) || 'pass',
                bundle: {
                    firstLoadKB: asNumber(bundleRaw.firstLoadKB),
                    totalClientKB: asNumber(bundleRaw.totalClientKB),
                    maxChunkKB: asNumber(bundleRaw.maxChunkKB),
                },
                vitals: {
                    lcpMs: asNumber(vitalsRaw.lcpMs),
                    inpMs: asNumber(vitalsRaw.inpMs),
                    cls: asNumber(vitalsRaw.cls),
                    ttfbMs: asNumber(vitalsRaw.ttfbMs),
                    fcpMs: asNumber(vitalsRaw.fcpMs),
                },
            };
        }),
    };
}

export function bundleStatus(actualKB: number, budgetKB: number): BudgetStatus {
    const ratio = actualKB / budgetKB;
    if (ratio > 1 + CI_OVERFLOW_TOLERANCE) return 'fail';
    if (ratio > 1) return 'warn';
    if (ratio > 0.9) return 'near';
    return 'pass';
}

export function vitalStatus(actual: number, budget: number, target?: number): BudgetStatus {
    if (!Number.isFinite(actual)) return 'fail';
    if (actual > budget) return 'fail';
    if (target !== undefined && actual > target) return 'near';
    return 'pass';
}

export function compareBudgets(report: LatestCiReport, baseline: BaselineFile): BudgetComparison {
    const bundle = {
        firstLoad: bundleStatus(report.latest.bundle.firstLoadKB, BUNDLE_BUDGETS.firstLoadMaxKB),
        totalClient: bundleStatus(
            report.latest.bundle.totalClientKB,
            BUNDLE_BUDGETS.totalClientJSMaxKB
        ),
        maxChunk: bundleStatus(report.latest.bundle.maxChunkKB, BUNDLE_BUDGETS.maxSingleChunkKB),
    };

    const vitals = {
        lcp: vitalStatus(
            report.latest.vitals.lcpMs,
            WEB_VITAL_BUDGETS.lcpMs,
            WEB_VITAL_TARGETS.lcpMs
        ),
        inp: vitalStatus(
            report.latest.vitals.inpMs,
            WEB_VITAL_BUDGETS.inpMs,
            WEB_VITAL_TARGETS.inpMs
        ),
        cls: vitalStatus(report.latest.vitals.cls, WEB_VITAL_BUDGETS.cls, WEB_VITAL_TARGETS.cls),
        ttfb: vitalStatus(
            report.latest.vitals.ttfbMs,
            WEB_VITAL_BUDGETS.ttfbMs,
            WEB_VITAL_TARGETS.ttfbMs
        ),
    };

    const violations: string[] = [];
    if (vitals.lcp === 'fail')
        violations.push(`LCP ${report.latest.vitals.lcpMs}ms > ${WEB_VITAL_BUDGETS.lcpMs}ms`);
    if (vitals.inp === 'fail')
        violations.push(`INP ${report.latest.vitals.inpMs}ms > ${WEB_VITAL_BUDGETS.inpMs}ms`);
    if (vitals.cls === 'fail')
        violations.push(`CLS ${report.latest.vitals.cls} > ${WEB_VITAL_BUDGETS.cls}`);
    if (vitals.ttfb === 'fail')
        violations.push(`TTFB ${report.latest.vitals.ttfbMs}ms > ${WEB_VITAL_BUDGETS.ttfbMs}ms`);

    if (bundle.firstLoad === 'fail') {
        violations.push(
            `First-load JS ${report.latest.bundle.firstLoadKB}KB > ${BUNDLE_BUDGETS.firstLoadMaxKB}KB`
        );
    }
    if (bundle.totalClient === 'fail') {
        violations.push(
            `Total client JS ${report.latest.bundle.totalClientKB}KB > ${BUNDLE_BUDGETS.totalClientJSMaxKB}KB`
        );
    }
    if (bundle.maxChunk === 'fail') {
        violations.push(
            `Largest chunk ${report.latest.bundle.maxChunkKB}KB > ${BUNDLE_BUDGETS.maxSingleChunkKB}KB`
        );
    }

    const regressions: string[] = [];
    if (report.latest.vitals.lcpMs > baseline.LCP.p75)
        regressions.push('LCP regressed vs baseline p75');
    if (report.latest.vitals.inpMs > baseline.INP.p75)
        regressions.push('INP regressed vs baseline p75');
    if (report.latest.vitals.cls > baseline.CLS.p75)
        regressions.push('CLS regressed vs baseline p75');
    if (report.latest.vitals.ttfbMs > baseline.TTFB.p75) {
        regressions.push('TTFB regressed vs baseline p75');
    }

    const previous = report.history.at(-2);
    if (previous) {
        if (report.latest.bundle.totalClientKB > previous.bundle.totalClientKB) {
            regressions.push('Total client JS increased vs previous run');
        }
        if (report.latest.bundle.maxChunkKB > previous.bundle.maxChunkKB) {
            regressions.push('Largest chunk increased vs previous run');
        }
    }

    const overall = violations.length > 0 || report.summary?.status === 'fail' ? 'fail' : 'pass';

    return {
        bundle,
        vitals,
        overall,
        regressions,
        violations,
    };
}

export function buildBaselineFromLatest(report: LatestCiReport): BaselineFile {
    return {
        LCP: { avg: report.latest.vitals.lcpMs, p75: report.latest.vitals.lcpMs },
        INP: { avg: report.latest.vitals.inpMs, p75: report.latest.vitals.inpMs },
        CLS: { avg: report.latest.vitals.cls, p75: report.latest.vitals.cls },
        FCP: {
            avg: report.latest.vitals.fcpMs || 0,
            p75: report.latest.vitals.fcpMs || 0,
        },
        TTFB: { avg: report.latest.vitals.ttfbMs, p75: report.latest.vitals.ttfbMs },
    };
}
