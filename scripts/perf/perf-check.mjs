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
    lcpMs: 2500,
    inpMs: 200,
    cls: 0.1,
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

    for (const filePath of reports) {
        const raw = JSON.parse(await fs.readFile(filePath, 'utf8'));
        const audits = raw?.audits || {};
        const lcp = auditValue(audits, ['largest-contentful-paint']);
        const inp = auditValue(audits, [
            'interaction-to-next-paint',
            'experimental-interaction-to-next-paint',
        ]);
        const cls = auditValue(audits, ['cumulative-layout-shift']);

        if (typeof lcp === 'number') lcpValues.push(lcp);
        if (typeof inp === 'number') inpValues.push(inp);
        if (typeof cls === 'number') clsValues.push(cls);
    }

    return {
        runs: reports.length,
        lcpP75: percentile(lcpValues, 0.75),
        inpP75: percentile(inpValues, 0.75),
        clsP75: percentile(clsValues, 0.75),
        lcpValues,
        inpValues,
        clsValues,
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

    if (metrics.lcpP75 === null || metrics.inpP75 === null || metrics.clsP75 === null) {
        violations.push('Missing required Lighthouse metrics (LCP/INP/CLS) in collected reports.');
    } else {
        if (metrics.lcpP75 > thresholds.lcpMs) {
            violations.push(`LCP p75 ${metrics.lcpP75}ms exceeded ${thresholds.lcpMs}ms`);
        }
        if (metrics.inpP75 > thresholds.inpMs) {
            violations.push(`INP p75 ${metrics.inpP75}ms exceeded ${thresholds.inpMs}ms`);
        }
        if (metrics.clsP75 > thresholds.cls) {
            violations.push(`CLS p75 ${metrics.clsP75} exceeded ${thresholds.cls}`);
        }

        const lcpDelta = pctDelta(baseline.webVitals.lcpMs, metrics.lcpP75);
        const inpDelta = pctDelta(baseline.webVitals.inpMs, metrics.inpP75);
        const clsDelta = pctDelta(baseline.webVitals.cls, metrics.clsP75);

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
                inpMs: thresholds.inpMs,
                cls: thresholds.cls,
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
