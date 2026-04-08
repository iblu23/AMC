#!/usr/bin/env node

import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = process.cwd();
const REPORTS_DIR = path.join(ROOT, 'performance', 'reports');
const BUNDLE_REPORT_PATH = path.join(REPORTS_DIR, 'bundle-budget-report.json');
const PERF_REPORT_PATH = path.join(REPORTS_DIR, 'lighthouse-webvitals-report.json');
const BASELINE_PATH = path.join(ROOT, 'performance', 'baseline.json');
const PUBLIC_BASELINE_PATH = path.join(ROOT, 'public', 'performance', 'baseline.json');

function hasApprovalFlag() {
    return process.argv.includes('--approve') || process.env.BASELINE_APPROVED === 'true';
}

async function readJson(filePath) {
    return JSON.parse(await fs.readFile(filePath, 'utf8'));
}

async function ensureExists(filePath) {
    try {
        await fs.access(filePath);
    } catch {
        throw new Error(`Required report not found: ${filePath}`);
    }
}

async function writeJson(filePath, value) {
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.writeFile(filePath, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

async function main() {
    if (!hasApprovalFlag()) {
        throw new Error(
            'Baseline update blocked. Re-run with --approve or BASELINE_APPROVED=true.'
        );
    }

    await ensureExists(BUNDLE_REPORT_PATH);
    await ensureExists(PERF_REPORT_PATH);

    const bundle = await readJson(BUNDLE_REPORT_PATH);
    const perf = await readJson(PERF_REPORT_PATH);

    const baseline = {
        version: '2026-04-08',
        updatedAt: new Date().toISOString(),
        bundle: {
            initialGzipKb: Number(bundle?.measured?.initialGzipKb) || 300,
            totalGzipKb: Number(bundle?.measured?.totalGzipKb) || 700,
        },
        webVitals: {
            lcpMs: Number(perf?.measured?.lcpP75) || 2500,
            fidMs: Number(perf?.measured?.fidP75) || 100,
            cls: Number(perf?.measured?.clsP75) || 0.1,
        },
        gpu: {
            memoryMb: Number(perf?.optionalGpu?.memoryMb) || 200,
            fps: Number(perf?.optionalGpu?.fps) || 60,
        },
        regression: {
            maxIncreasePercent: 10,
        },
    };

    await writeJson(BASELINE_PATH, baseline);

    const runtimeBaseline = {
        LCP: { avg: baseline.webVitals.lcpMs, p75: baseline.webVitals.lcpMs },
        INP: { avg: baseline.webVitals.fidMs, p75: baseline.webVitals.fidMs },
        CLS: { avg: baseline.webVitals.cls, p75: baseline.webVitals.cls },
        FCP: { avg: 1800, p75: 1800 },
        TTFB: { avg: 800, p75: 800 },
    };
    await writeJson(PUBLIC_BASELINE_PATH, runtimeBaseline);

    process.stdout.write(`Baseline updated:\n- ${BASELINE_PATH}\n- ${PUBLIC_BASELINE_PATH}\n`);
}

main().catch((error) => {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
});
