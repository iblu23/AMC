#!/usr/bin/env node

import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = process.cwd();
const NEXT_DIR = path.join(ROOT, '.next');
const BASELINE_PATH = path.join(ROOT, 'performance', 'baseline.json');
const REPORTS_DIR = path.join(ROOT, 'performance', 'reports');
const REPORT_PATH = path.join(REPORTS_DIR, 'bundle-budget-report.json');

const DEFAULT_THRESHOLDS = {
    initialGzipKb: 300,
    totalGzipKb: 700,
};

function pctDelta(before, after) {
    if (!Number.isFinite(before) || before <= 0 || !Number.isFinite(after)) {
        return null;
    }

    return Number((((after - before) / before) * 100).toFixed(2));
}

function gzipSize(filePath) {
    return fs
        .readFile(filePath)
        .then((buffer) => zlib.gzipSync(buffer, { level: 9 }).length)
        .catch(() => 0);
}

async function fileExists(filePath) {
    try {
        await fs.access(filePath);
        return true;
    } catch {
        return false;
    }
}

async function collectJsFiles(dirPath) {
    const entries = await fs.readdir(dirPath, { withFileTypes: true });
    const files = [];

    for (const entry of entries) {
        const fullPath = path.join(dirPath, entry.name);
        if (entry.isDirectory()) {
            files.push(...(await collectJsFiles(fullPath)));
        } else if (entry.isFile() && entry.name.endsWith('.js')) {
            files.push(fullPath);
        }
    }

    return files;
}

async function loadBaseline() {
    if (!(await fileExists(BASELINE_PATH))) {
        return {
            bundle: {
                initialGzipKb: DEFAULT_THRESHOLDS.initialGzipKb,
                totalGzipKb: DEFAULT_THRESHOLDS.totalGzipKb,
            },
            regression: {
                maxIncreasePercent: 10,
            },
        };
    }

    const raw = JSON.parse(await fs.readFile(BASELINE_PATH, 'utf8'));
    return {
        bundle: {
            initialGzipKb: Number(raw?.bundle?.initialGzipKb) || DEFAULT_THRESHOLDS.initialGzipKb,
            totalGzipKb: Number(raw?.bundle?.totalGzipKb) || DEFAULT_THRESHOLDS.totalGzipKb,
        },
        regression: {
            maxIncreasePercent: Number(raw?.regression?.maxIncreasePercent) || 10,
        },
    };
}

async function computeBundleMetrics() {
    const manifestPath = path.join(NEXT_DIR, 'build-manifest.json');
    const chunksRoot = path.join(NEXT_DIR, 'static');

    if (!(await fileExists(manifestPath)) || !(await fileExists(chunksRoot))) {
        throw new Error('Missing Next.js build output. Run npm run build first.');
    }

    const manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8'));
    const shared = [
        ...(Array.isArray(manifest.rootMainFiles) ? manifest.rootMainFiles : []),
        ...(Array.isArray(manifest.polyfillFiles) ? manifest.polyfillFiles : []),
    ];

    let initialGzipBytes = 0;
    for (const relative of shared) {
        const absolute = path.join(NEXT_DIR, relative);
        initialGzipBytes += await gzipSize(absolute);
    }

    const jsFiles = await collectJsFiles(chunksRoot);
    let totalGzipBytes = 0;
    for (const filePath of jsFiles) {
        totalGzipBytes += await gzipSize(filePath);
    }

    return {
        initialGzipKb: Number((initialGzipBytes / 1024).toFixed(2)),
        totalGzipKb: Number((totalGzipBytes / 1024).toFixed(2)),
        sharedChunks: shared,
        chunkCount: jsFiles.length,
    };
}

async function main() {
    const baseline = await loadBaseline();
    const measured = await computeBundleMetrics();

    const violations = [];
    const regressions = [];

    if (measured.initialGzipKb > DEFAULT_THRESHOLDS.initialGzipKb) {
        violations.push(
            `Bundle initial gzip ${measured.initialGzipKb}KB exceeded ${DEFAULT_THRESHOLDS.initialGzipKb}KB`
        );
    }

    if (measured.totalGzipKb > DEFAULT_THRESHOLDS.totalGzipKb) {
        violations.push(
            `Bundle total gzip ${measured.totalGzipKb}KB exceeded ${DEFAULT_THRESHOLDS.totalGzipKb}KB`
        );
    }

    const initialDelta = pctDelta(baseline.bundle.initialGzipKb, measured.initialGzipKb);
    const totalDelta = pctDelta(baseline.bundle.totalGzipKb, measured.totalGzipKb);

    if (initialDelta !== null && initialDelta > baseline.regression.maxIncreasePercent) {
        regressions.push(
            `Initial bundle regressed by ${initialDelta}% (baseline ${baseline.bundle.initialGzipKb}KB)`
        );
    }

    if (totalDelta !== null && totalDelta > baseline.regression.maxIncreasePercent) {
        regressions.push(
            `Total bundle regressed by ${totalDelta}% (baseline ${baseline.bundle.totalGzipKb}KB)`
        );
    }

    const status = violations.length === 0 && regressions.length === 0 ? 'pass' : 'fail';
    const report = {
        metadata: {
            generatedAt: new Date().toISOString(),
            kind: 'bundle-budget-report',
        },
        thresholds: DEFAULT_THRESHOLDS,
        baseline: baseline.bundle,
        measured: {
            initialGzipKb: measured.initialGzipKb,
            totalGzipKb: measured.totalGzipKb,
        },
        deltas: {
            initialPercent: initialDelta,
            totalPercent: totalDelta,
        },
        details: {
            chunkCount: measured.chunkCount,
            sharedChunks: measured.sharedChunks,
        },
        violations,
        regressions,
        status,
    };

    await fs.mkdir(REPORTS_DIR, { recursive: true });
    await fs.writeFile(REPORT_PATH, `${JSON.stringify(report, null, 2)}\n`, 'utf8');

    process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);

    if (status === 'fail') {
        process.exitCode = 1;
    }
}

main().catch((error) => {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
});
