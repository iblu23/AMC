#!/usr/bin/env node
/**
 * generate-baseline.mjs
 *
 * Deterministic script that writes performance/baseline.json with both:
 *   - webVitals.* keys (consumed by perf-check.mjs / size-check.mjs)
 *   - LCP/INP/CLS/FCP/TTFB keys (consumed by normalizeBaseline in the dashboard)
 *
 * Optionally merges measured values from .lighthouseci reports when available.
 *
 * Usage:
 *   node scripts/perf/generate-baseline.mjs                  <- deterministic defaults
 *   node scripts/perf/generate-baseline.mjs --from-lhci      <- merge latest LHCI runs
 *   node scripts/perf/generate-baseline.mjs --lcp 1800 --inp 150 --cls 0.05
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';

const ROOT = process.cwd();
const BASELINE_PATH = path.join(ROOT, 'performance', 'baseline.json');
const LIGHTHOUSE_DIR = path.join(ROOT, '.lighthouseci');

const DEFAULTS = {
    lcpMs: 2500,
    inpMs: 200,
    cls: 0.1,
    fcpMs: 1800,
    ttfbMs: 800,
    initialGzipKb: 300,
    totalGzipKb: 700,
    gpuMemoryMb: 200,
    gpuFps: 60,
    maxIncreasePercent: 10,
};

function parseArgs(argv) {
    const args = {
        fromLhci: false,
        lcpMs: null,
        inpMs: null,
        cls: null,
        fcpMs: null,
        ttfbMs: null,
    };

    for (let i = 0; i < argv.length; i += 1) {
        const arg = argv[i];
        const next = argv[i + 1];
        if (arg === '--from-lhci') {
            args.fromLhci = true;
        } else if (arg === '--lcp' && next) {
            args.lcpMs = Number(next);
            i += 1;
        } else if (arg === '--inp' && next) {
            args.inpMs = Number(next);
            i += 1;
        } else if (arg === '--cls' && next) {
            args.cls = Number(next);
            i += 1;
        } else if (arg === '--fcp' && next) {
            args.fcpMs = Number(next);
            i += 1;
        } else if (arg === '--ttfb' && next) {
            args.ttfbMs = Number(next);
            i += 1;
        }
    }

    return args;
}

function percentile(values, p) {
    if (!values.length) return null;
    const sorted = [...values].sort((a, b) => a - b);
    const index = Math.min(sorted.length - 1, Math.max(0, Math.ceil(p * sorted.length) - 1));
    return Number(sorted[index].toFixed(2));
}

function auditValue(audits, keys) {
    for (const key of keys) {
        const value = audits?.[key]?.numericValue;
        if (typeof value === 'number' && Number.isFinite(value)) return value;
    }
    return null;
}

async function fileExists(filePath) {
    try {
        await fs.access(filePath);
        return true;
    } catch {
        return false;
    }
}

async function readLhciMetrics() {
    if (!(await fileExists(LIGHTHOUSE_DIR))) return null;

    let entries;
    try {
        entries = await fs.readdir(LIGHTHOUSE_DIR);
    } catch {
        return null;
    }

    const reports = entries
        .filter((name) => name.startsWith('lhr-') && name.endsWith('.json'))
        .map((name) => path.join(LIGHTHOUSE_DIR, name));

    if (!reports.length) return null;

    const lcpValues = [];
    const inpValues = [];
    const clsValues = [];
    const fcpValues = [];
    const ttfbValues = [];

    for (const filePath of reports) {
        try {
            const raw = JSON.parse(await fs.readFile(filePath, 'utf8'));
            const audits = raw?.audits || {};
            const lcp = auditValue(audits, ['largest-contentful-paint']);
            const inp = auditValue(audits, [
                'interaction-to-next-paint',
                'experimental-interaction-to-next-paint',
            ]);
            const cls = auditValue(audits, ['cumulative-layout-shift']);
            const fcp = auditValue(audits, ['first-contentful-paint']);
            const ttfb = auditValue(audits, ['server-response-time', 'time-to-first-byte']);

            if (typeof lcp === 'number') lcpValues.push(lcp);
            if (typeof inp === 'number') inpValues.push(inp);
            if (typeof cls === 'number') clsValues.push(cls);
            if (typeof fcp === 'number') fcpValues.push(fcp);
            if (typeof ttfb === 'number') ttfbValues.push(ttfb);
        } catch {
            // Skip malformed reports.
        }
    }

    return {
        lcpP75: percentile(lcpValues, 0.75),
        inpP75: percentile(inpValues, 0.75),
        clsP75: percentile(clsValues, 0.75),
        fcpP75: percentile(fcpValues, 0.75),
        ttfbP75: percentile(ttfbValues, 0.75),
        runs: reports.length,
    };
}

async function main() {
    const args = parseArgs(process.argv.slice(2));

    let measured = null;
    if (args.fromLhci) {
        measured = await readLhciMetrics();
        if (measured) {
            process.stdout.write(`Merged ${measured.runs} LHCI run(s).\n`);
        } else {
            process.stdout.write('No LHCI reports found — using defaults.\n');
        }
    }

    const lcpMs = args.lcpMs ?? measured?.lcpP75 ?? DEFAULTS.lcpMs;
    const inpMs = args.inpMs ?? measured?.inpP75 ?? DEFAULTS.inpMs;
    const cls = args.cls ?? measured?.clsP75 ?? DEFAULTS.cls;
    const fcpMs = args.fcpMs ?? measured?.fcpP75 ?? DEFAULTS.fcpMs;
    const ttfbMs = args.ttfbMs ?? measured?.ttfbP75 ?? DEFAULTS.ttfbMs;

    const baseline = {
        version: new Date().toISOString().slice(0, 10),
        updatedAt: new Date().toISOString(),
        bundle: {
            initialGzipKb: DEFAULTS.initialGzipKb,
            totalGzipKb: DEFAULTS.totalGzipKb,
        },
        // webVitals.* — consumed by perf-check.mjs and size-check.mjs
        webVitals: {
            lcpMs,
            inpMs,
            cls,
            fcpMs,
            ttfbMs,
        },
        // LCP/INP/CLS/FCP/TTFB — consumed by normalizeBaseline() in the dashboard
        LCP: { avg: lcpMs, p75: lcpMs },
        INP: { avg: inpMs, p75: inpMs },
        CLS: { avg: cls, p75: cls },
        FCP: { avg: fcpMs, p75: fcpMs },
        TTFB: { avg: ttfbMs, p75: ttfbMs },
        gpu: {
            memoryMb: DEFAULTS.gpuMemoryMb,
            fps: DEFAULTS.gpuFps,
        },
        regression: {
            maxIncreasePercent: DEFAULTS.maxIncreasePercent,
        },
    };

    await fs.mkdir(path.dirname(BASELINE_PATH), { recursive: true });
    await fs.writeFile(BASELINE_PATH, `${JSON.stringify(baseline, null, 4)}\n`, 'utf8');

    process.stdout.write(`Baseline written to ${path.relative(ROOT, BASELINE_PATH)}\n`);
    process.stdout.write(
        `  LCP ${lcpMs}ms  INP ${inpMs}ms  CLS ${cls}  FCP ${fcpMs}ms  TTFB ${ttfbMs}ms\n`
    );
}

main().catch((error) => {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
});
