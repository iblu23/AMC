#!/usr/bin/env node

import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = process.cwd();
const REPORTS_DIR = path.join(ROOT, 'performance', 'reports');
const SUMMARY_PATH = path.join(REPORTS_DIR, 'latest-gate-summary.json');
const PERF_REPORT_PATH = path.join(REPORTS_DIR, 'lighthouse-webvitals-report.json');

function parseArgs(argv) {
    const parsed = {
        stage: 'unknown',
        json: false,
    };

    for (const arg of argv) {
        if (arg.startsWith('--stage=')) {
            parsed.stage = arg.slice('--stage='.length) || 'unknown';
            continue;
        }

        if (arg === '--json') {
            parsed.json = true;
        }
    }

    return parsed;
}

async function readJson(filePath) {
    const raw = await fs.readFile(filePath, 'utf8');
    return JSON.parse(raw);
}

async function fileExists(filePath) {
    try {
        await fs.access(filePath);
        return true;
    } catch {
        return false;
    }
}

function formatMetric(value, suffix = '') {
    if (value === null || value === undefined || Number.isNaN(value)) return 'n/a';
    return `${value}${suffix}`;
}

async function main() {
    const args = parseArgs(process.argv.slice(2));

    const hasSummary = await fileExists(SUMMARY_PATH);
    const hasPerf = await fileExists(PERF_REPORT_PATH);

    if (!hasSummary && !hasPerf) {
        throw new Error(
            'Missing performance reports. Run "npm run perf:check -- --stage=<stage>" first.'
        );
    }

    const [summary, perf] = await Promise.all([
        hasSummary ? readJson(SUMMARY_PATH) : Promise.resolve({}),
        hasPerf ? readJson(PERF_REPORT_PATH) : Promise.resolve({}),
    ]);

    const payload = {
        metadata: {
            generatedAt: new Date().toISOString(),
            stage: args.stage,
            kind: 'canary-performance-report',
        },
        status: summary.status,
        measured: {
            lcpP75: summary?.measured?.webVitals?.lcpP75 ?? perf?.measured?.lcpP75 ?? null,
            inpP75: summary?.measured?.webVitals?.inpP75 ?? perf?.measured?.inpP75 ?? null,
            clsP75: summary?.measured?.webVitals?.clsP75 ?? perf?.measured?.clsP75 ?? null,
            runs: perf?.measured?.runs ?? null,
        },
        thresholds: {
            lcpMs: summary?.thresholds?.webVitals?.lcpMs ?? perf?.thresholds?.lcpMs ?? null,
            inpMs: summary?.thresholds?.webVitals?.inpMs ?? perf?.thresholds?.inpMs ?? null,
            cls: summary?.thresholds?.webVitals?.cls ?? perf?.thresholds?.cls ?? null,
        },
        violations: summary?.violations ?? perf?.violations ?? [],
        regressions: summary?.regressions ?? perf?.regressions ?? [],
    };

    if (args.json) {
        process.stdout.write(`${JSON.stringify(payload, null, 2)}\n`);
        return;
    }

    const lines = [
        `Stage: ${payload.metadata.stage}`,
        `Status: ${payload.status}`,
        `LCP p75: ${formatMetric(payload.measured.lcpP75, 'ms')} (threshold ${formatMetric(payload.thresholds.lcpMs, 'ms')})`,
        `INP p75: ${formatMetric(payload.measured.inpP75, 'ms')} (threshold ${formatMetric(payload.thresholds.inpMs, 'ms')})`,
        `CLS p75: ${formatMetric(payload.measured.clsP75)} (threshold ${formatMetric(payload.thresholds.cls)})`,
        `Runs: ${formatMetric(payload.measured.runs)}`,
    ];

    if (payload.violations.length > 0) {
        lines.push(`Violations: ${payload.violations.join(' | ')}`);
    }

    if (payload.regressions.length > 0) {
        lines.push(`Regressions: ${payload.regressions.join(' | ')}`);
    }

    process.stdout.write(`${lines.join('\n')}\n`);
}

main().catch((error) => {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
});
