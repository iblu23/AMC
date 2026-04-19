#!/usr/bin/env node

import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = process.cwd();
const BASELINE_PATH = path.join(ROOT, 'performance', 'baseline.json');
const REPORTS_DIR = path.join(ROOT, 'performance', 'reports');
const BUNDLE_REPORT_PATH = path.join(REPORTS_DIR, 'bundle-budget-report.json');
const PERF_REPORT_PATH = path.join(REPORTS_DIR, 'lighthouse-webvitals-report.json');
const SUMMARY_PATH = path.join(REPORTS_DIR, 'latest-gate-summary.json');
const LIGHTHOUSE_DIR = path.join(ROOT, '.lighthouseci');

const DEFAULT_THRESHOLDS = {
    // Targets (green zone — aspirational)
    lcpMs: 2000,
    inpMs: 150,
    cls: 0.05,
    fcpMs: 1200,
    tbtMs: 150,
    // Acceptable maximums (hard-fail zone)
    lcpAcceptableMs: 2200,
    inpAcceptableMs: 200,
    clsAcceptable: 0.1,
    fcpAcceptableMs: 1500,
    tbtAcceptableMs: 300,
    gpuMemoryMb: 200,
    gpuFps: 60,
};

function parseDurationMs(value) {
    if (typeof value !== 'string') return null;
    const normalized = value.trim().toLowerCase();
    if (!normalized) return null;

    if (normalized.endsWith('ms')) {
        const parsed = Number(normalized.slice(0, -2));
        return Number.isFinite(parsed) ? parsed : null;
    }

    const parsed = Number(normalized);
    return Number.isFinite(parsed) ? parsed : null;
}

function parseArgs(argv) {
    const parsed = {
        stage: 'unknown',
        expectLcpMs: null,
    };

    for (const arg of argv) {
        if (arg.startsWith('--stage=')) {
            parsed.stage = arg.slice('--stage='.length) || 'unknown';
            continue;
        }

        if (arg.startsWith('--expect-lcp=')) {
            parsed.expectLcpMs = parseDurationMs(arg.slice('--expect-lcp='.length));
            continue;
        }

        if (arg.startsWith('--expect-lcp-ms=')) {
            parsed.expectLcpMs = parseDurationMs(arg.slice('--expect-lcp-ms='.length));
        }
    }

    return parsed;
}

function percentile(values, p) {
    if (!values.length) return null;
    const sorted = [...values].sort((a, b) => a - b);
    const index = Math.min(sorted.length - 1, Math.max(0, Math.ceil(p * sorted.length) - 1));
    return Number(sorted[index].toFixed(2));
}

function pctDelta(before, after) {
    if (!Number.isFinite(before) || before <= 0 || !Number.isFinite(after)) {
        return null;
    }

    return Number((((after - before) / before) * 100).toFixed(2));
}

async function fileExists(filePath) {
    try {
        await fs.access(filePath);
        return true;
    } catch {
        return false;
    }
}

async function loadBaseline() {
    const fallback = {
        webVitals: {
            lcpMs: DEFAULT_THRESHOLDS.lcpMs,
            inpMs: DEFAULT_THRESHOLDS.inpMs,
            cls: DEFAULT_THRESHOLDS.cls,
        },
        gpu: {
            memoryMb: DEFAULT_THRESHOLDS.gpuMemoryMb,
            fps: DEFAULT_THRESHOLDS.gpuFps,
        },
        regression: {
            maxIncreasePercent: 10,
        },
    };

    if (!(await fileExists(BASELINE_PATH))) return fallback;

    const raw = JSON.parse(await fs.readFile(BASELINE_PATH, 'utf8'));
    return {
        webVitals: {
            lcpMs: Number(raw?.webVitals?.lcpMs) || fallback.webVitals.lcpMs,
            inpMs:
                Number(raw?.webVitals?.inpMs ?? raw?.webVitals?.fidMs) || fallback.webVitals.inpMs,
            cls: Number(raw?.webVitals?.cls) || fallback.webVitals.cls,
            fcpMs: Number(raw?.webVitals?.fcpMs) || 1200,
            tbtMs: Number(raw?.webVitals?.tbtMs) || 150,
        },
        gpu: {
            memoryMb: Number(raw?.gpu?.memoryMb) || fallback.gpu.memoryMb,
            fps: Number(raw?.gpu?.fps) || fallback.gpu.fps,
        },
        regression: {
            maxIncreasePercent: Number(raw?.regression?.maxIncreasePercent) || 10,
        },
    };
}

async function listLighthouseReports() {
    if (!(await fileExists(LIGHTHOUSE_DIR))) {
        throw new Error('Missing .lighthouseci directory. Run LHCI collect before perf:check.');
    }

    const entries = await fs.readdir(LIGHTHOUSE_DIR);
    return entries
        .filter((name) => name.startsWith('lhr-') && name.endsWith('.json'))
        .map((name) => path.join(LIGHTHOUSE_DIR, name));
}

function auditValue(audits, keys) {
    for (const key of keys) {
        const value = audits?.[key]?.numericValue;
        if (typeof value === 'number' && Number.isFinite(value)) return value;
    }
    return null;
}

async function loadLighthouseMetrics() {
    const reports = await listLighthouseReports();
    if (!reports.length) {
        throw new Error('No Lighthouse JSON reports found in .lighthouseci.');
    }

    const lcpValues = [];
    const inpValues = [];
    const clsValues = [];
    const fcpValues = [];
    const tbtValues = [];

    for (const filePath of reports) {
        const raw = JSON.parse(await fs.readFile(filePath, 'utf8'));
        const audits = raw?.audits || {};
        const lcp = auditValue(audits, ['largest-contentful-paint']);
        const inp = auditValue(audits, [
            'interaction-to-next-paint',
            'experimental-interaction-to-next-paint',
        ]);
        const cls = auditValue(audits, ['cumulative-layout-shift']);
        const fcp = auditValue(audits, ['first-contentful-paint']);
        const tbt = auditValue(audits, ['total-blocking-time']);

        if (typeof lcp === 'number') lcpValues.push(lcp);
        if (typeof inp === 'number') inpValues.push(inp);
        if (typeof cls === 'number') clsValues.push(cls);
        if (typeof fcp === 'number') fcpValues.push(fcp);
        if (typeof tbt === 'number') tbtValues.push(tbt);
    }

    return {
        runs: reports.length,
        lcpP75: percentile(lcpValues, 0.75),
        inpP75: percentile(inpValues, 0.75),
        clsP75: percentile(clsValues, 0.75),
        fcpP75: percentile(fcpValues, 0.75),
        tbtP75: percentile(tbtValues, 0.75),
        lcpValues,
        inpValues,
        clsValues,
        fcpValues,
        tbtValues,
    };
}

async function loadOptionalGpuMetrics() {
    const gpuPath = path.join(REPORTS_DIR, 'gpu-metrics.json');
    if (!(await fileExists(gpuPath))) {
        return { available: false };
    }

    const raw = JSON.parse(await fs.readFile(gpuPath, 'utf8'));
    return {
        available: true,
        memoryMb: Number(raw?.memoryMb) || null,
        fps: Number(raw?.fps) || null,
        source: gpuPath,
    };
}

async function loadBundleReport() {
    if (!(await fileExists(BUNDLE_REPORT_PATH))) {
        return null;
    }

    return JSON.parse(await fs.readFile(BUNDLE_REPORT_PATH, 'utf8'));
}

async function main() {
    const cli = parseArgs(process.argv.slice(2));
    const baseline = await loadBaseline();
    const metrics = await loadLighthouseMetrics();
    const gpu = await loadOptionalGpuMetrics();
    const bundleReport = await loadBundleReport();

    const thresholds = {
        ...DEFAULT_THRESHOLDS,
        lcpMs: cli.expectLcpMs ?? DEFAULT_THRESHOLDS.lcpMs,
    };

    const violations = [];
    const regressions = [];

    // LCP and CLS are required; INP/FCP/TBT are optional in headless runs
    if (metrics.lcpP75 === null || metrics.clsP75 === null) {
        violations.push('Missing required Lighthouse metrics (LCP/CLS) in collected reports.');
    } else {
        // Hard fail: acceptable maximums
        if (metrics.lcpP75 > thresholds.lcpAcceptableMs) {
            violations.push(
                `LCP p75 ${metrics.lcpP75}ms exceeded acceptable max ${thresholds.lcpAcceptableMs}ms`
            );
        } else if (metrics.lcpP75 > thresholds.lcpMs) {
            regressions.push(
                `LCP p75 ${metrics.lcpP75}ms is above target ${thresholds.lcpMs}ms (acceptable ≤ ${thresholds.lcpAcceptableMs}ms)`
            );
        }
        if (metrics.inpP75 !== null) {
            if (metrics.inpP75 > thresholds.inpAcceptableMs) {
                violations.push(
                    `INP p75 ${metrics.inpP75}ms exceeded acceptable max ${thresholds.inpAcceptableMs}ms`
                );
            } else if (metrics.inpP75 > thresholds.inpMs) {
                regressions.push(
                    `INP p75 ${metrics.inpP75}ms is above target ${thresholds.inpMs}ms (acceptable ≤ ${thresholds.inpAcceptableMs}ms)`
                );
            }
        }
        if (metrics.clsP75 > thresholds.clsAcceptable) {
            violations.push(
                `CLS p75 ${metrics.clsP75} exceeded acceptable max ${thresholds.clsAcceptable}`
            );
        } else if (metrics.clsP75 > thresholds.cls) {
            regressions.push(
                `CLS p75 ${metrics.clsP75} is above target ${thresholds.cls} (acceptable ≤ ${thresholds.clsAcceptable})`
            );
        }
        if (metrics.fcpP75 !== null && metrics.fcpP75 > thresholds.fcpAcceptableMs) {
            violations.push(
                `FCP p75 ${metrics.fcpP75}ms exceeded acceptable max ${thresholds.fcpAcceptableMs}ms`
            );
        } else if (metrics.fcpP75 !== null && metrics.fcpP75 > thresholds.fcpMs) {
            regressions.push(`FCP p75 ${metrics.fcpP75}ms is above target ${thresholds.fcpMs}ms`);
        }
        if (metrics.tbtP75 !== null && metrics.tbtP75 > thresholds.tbtAcceptableMs) {
            violations.push(
                `TBT p75 ${metrics.tbtP75}ms exceeded acceptable max ${thresholds.tbtAcceptableMs}ms`
            );
        } else if (metrics.tbtP75 !== null && metrics.tbtP75 > thresholds.tbtMs) {
            regressions.push(`TBT p75 ${metrics.tbtP75}ms is above target ${thresholds.tbtMs}ms`);
        }

        const lcpDelta = pctDelta(baseline.webVitals.lcpMs, metrics.lcpP75);
        const inpDelta =
            metrics.inpP75 !== null ? pctDelta(baseline.webVitals.inpMs, metrics.inpP75) : null;
        const clsDelta = pctDelta(baseline.webVitals.cls, metrics.clsP75);
        const fcpDelta =
            metrics.fcpP75 !== null ? pctDelta(baseline.webVitals.fcpMs, metrics.fcpP75) : null;
        const tbtDelta =
            metrics.tbtP75 !== null ? pctDelta(baseline.webVitals.tbtMs, metrics.tbtP75) : null;

        if (lcpDelta !== null && lcpDelta > baseline.regression.maxIncreasePercent) {
            regressions.push(
                `LCP regressed by ${lcpDelta}% vs baseline ${baseline.webVitals.lcpMs}ms`
            );
        }
        if (inpDelta !== null && inpDelta > baseline.regression.maxIncreasePercent) {
            regressions.push(
                `INP regressed by ${inpDelta}% vs baseline ${baseline.webVitals.inpMs}ms`
            );
        }
        if (clsDelta !== null && clsDelta > baseline.regression.maxIncreasePercent) {
            regressions.push(`CLS regressed by ${clsDelta}% vs baseline ${baseline.webVitals.cls}`);
        }
        if (fcpDelta !== null && fcpDelta > baseline.regression.maxIncreasePercent) {
            regressions.push(
                `FCP regressed by ${fcpDelta}% vs baseline ${baseline.webVitals.fcpMs}ms`
            );
        }
        if (tbtDelta !== null && tbtDelta > baseline.regression.maxIncreasePercent) {
            regressions.push(
                `TBT regressed by ${tbtDelta}% vs baseline ${baseline.webVitals.tbtMs}ms`
            );
        }
    }

    if (gpu.available) {
        if (typeof gpu.memoryMb === 'number' && gpu.memoryMb > thresholds.gpuMemoryMb) {
            violations.push(`GPU memory ${gpu.memoryMb}MB exceeded ${thresholds.gpuMemoryMb}MB`);
        }
        if (typeof gpu.fps === 'number' && gpu.fps < thresholds.gpuFps) {
            violations.push(`GPU FPS ${gpu.fps} dropped below ${thresholds.gpuFps}`);
        }
    }

    const status = violations.length === 0 && regressions.length === 0 ? 'pass' : 'fail';

    const perfReport = {
        metadata: {
            generatedAt: new Date().toISOString(),
            kind: 'lighthouse-webvitals-report',
            stage: cli.stage,
        },
        thresholds,
        baseline,
        measured: {
            lcpP75: metrics.lcpP75,
            inpP75: metrics.inpP75,
            clsP75: metrics.clsP75,
            fcpP75: metrics.fcpP75,
            tbtP75: metrics.tbtP75,
            runs: metrics.runs,
        },
        optionalGpu: gpu,
        violations,
        regressions,
        status,
    };

    const summary = {
        metadata: {
            generatedAt: perfReport.metadata.generatedAt,
            kind: 'latest-gate-summary',
        },
        status,
        thresholds: {
            bundle: {
                initialGzipKb: 300,
                totalGzipKb: 700,
            },
            webVitals: {
                lcpMs: thresholds.lcpMs,
                lcpAcceptableMs: thresholds.lcpAcceptableMs,
                inpMs: thresholds.inpMs,
                inpAcceptableMs: thresholds.inpAcceptableMs,
                cls: thresholds.cls,
                clsAcceptable: thresholds.clsAcceptable,
                fcpMs: thresholds.fcpMs,
                tbtMs: thresholds.tbtMs,
            },
            gpu: {
                memoryMb: thresholds.gpuMemoryMb,
                fps: thresholds.gpuFps,
            },
        },
        measured: {
            bundle: bundleReport?.measured || null,
            webVitals: {
                lcpP75: metrics.lcpP75,
                inpP75: metrics.inpP75,
                clsP75: metrics.clsP75,
                fcpP75: metrics.fcpP75,
                tbtP75: metrics.tbtP75,
            },
            gpu: gpu.available
                ? {
                      memoryMb: gpu.memoryMb,
                      fps: gpu.fps,
                  }
                : null,
        },
        violations,
        regressions,
        audit: {
            bundleReport: path.relative(ROOT, BUNDLE_REPORT_PATH),
            perfReport: path.relative(ROOT, PERF_REPORT_PATH),
            baseline: path.relative(ROOT, BASELINE_PATH),
        },
    };

    await fs.mkdir(REPORTS_DIR, { recursive: true });
    await fs.writeFile(PERF_REPORT_PATH, `${JSON.stringify(perfReport, null, 2)}\n`, 'utf8');
    await fs.writeFile(SUMMARY_PATH, `${JSON.stringify(summary, null, 2)}\n`, 'utf8');

    process.stdout.write(`${JSON.stringify(summary, null, 2)}\n`);
    if (status === 'fail') {
        process.stderr.write(
            `Performance gate failed: ${[...violations, ...regressions].join(' | ')}\n`
        );
        process.exitCode = 1;
    }
}

main().catch((error) => {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
});
