#!/usr/bin/env node

import fs from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';

function toKb(bytes) {
    return Number((bytes / 1024).toFixed(2));
}

function pctDelta(before, after) {
    if (!Number.isFinite(before) || before <= 0 || !Number.isFinite(after)) {
        return null;
    }
    return Number((((after - before) / before) * 100).toFixed(2));
}

function parseArgs(argv) {
    const args = {
        out: '.next/analyze/runtime-summary.json',
        baselineBundle: '',
        currentBundle: '',
        baselineVitals: '',
        currentVitals: '',
        nextDir: '.next',
    };

    for (let i = 0; i < argv.length; i += 1) {
        const arg = argv[i];
        const next = argv[i + 1];
        if (!next) continue;

        if (arg === '--out') {
            args.out = next;
            i += 1;
        } else if (arg === '--baseline-bundle') {
            args.baselineBundle = next;
            i += 1;
        } else if (arg === '--current-bundle') {
            args.currentBundle = next;
            i += 1;
        } else if (arg === '--baseline-vitals') {
            args.baselineVitals = next;
            i += 1;
        } else if (arg === '--current-vitals') {
            args.currentVitals = next;
            i += 1;
        } else if (arg === '--next-dir') {
            args.nextDir = next;
            i += 1;
        }
    }

    return args;
}

async function maybeReadJson(filePath) {
    try {
        const raw = await fs.readFile(filePath, 'utf8');
        return JSON.parse(raw);
    } catch {
        return null;
    }
}

async function listFilesRecursively(rootDir) {
    const entries = await fs.readdir(rootDir, { withFileTypes: true });
    const files = [];

    for (const entry of entries) {
        const fullPath = path.join(rootDir, entry.name);
        if (entry.isDirectory()) {
            files.push(...(await listFilesRecursively(fullPath)));
        } else {
            files.push(fullPath);
        }
    }

    return files;
}

async function computeChunkSizes(nextDir) {
    const chunksDir = path.join(nextDir, 'static', 'chunks');
    try {
        const allFiles = await listFilesRecursively(chunksDir);
        const jsFiles = allFiles.filter((file) => file.endsWith('.js'));

        const sizes = await Promise.all(
            jsFiles.map(async (filePath) => {
                const stat = await fs.stat(filePath);
                return {
                    file: path.relative(nextDir, filePath).replaceAll('\\\\', '/'),
                    bytes: stat.size,
                };
            })
        );

        sizes.sort((a, b) => b.bytes - a.bytes);

        return {
            totalClientJsBytes: sizes.reduce((acc, item) => acc + item.bytes, 0),
            allChunks: sizes,
            topChunks: sizes.slice(0, 20),
        };
    } catch {
        return {
            totalClientJsBytes: 0,
            allChunks: [],
            topChunks: [],
        };
    }
}

async function computeRouteSizes(nextDir, chunkSizesMap) {
    const appBuildManifestPath = path.join(nextDir, 'app-build-manifest.json');
    const appBuildManifest = await maybeReadJson(appBuildManifestPath);

    if (!appBuildManifest || !appBuildManifest.pages) {
        return [];
    }

    const routes = Object.entries(appBuildManifest.pages).map(([route, files]) => {
        const jsFiles = (Array.isArray(files) ? files : []).filter(
            (value) => typeof value === 'string' && value.endsWith('.js')
        );
        const bytes = jsFiles.reduce((acc, file) => acc + (chunkSizesMap.get(file) ?? 0), 0);
        return {
            route,
            bytes,
            kb: toKb(bytes),
            jsFilesCount: jsFiles.length,
        };
    });

    routes.sort((a, b) => b.bytes - a.bytes);
    return routes.slice(0, 20);
}

function summarizeVitals(vitalsDoc) {
    if (!vitalsDoc || !Array.isArray(vitalsDoc.routes)) {
        return null;
    }

    const byMetric = {
        LCP: [],
        INP: [],
        CLS: [],
        TTFB: [],
    };

    for (const route of vitalsDoc.routes) {
        const aggregate = route?.aggregate;
        for (const metricName of Object.keys(byMetric)) {
            const median = aggregate?.[metricName]?.median;
            if (Number.isFinite(median)) {
                byMetric[metricName].push(median);
            }
        }
    }

    const med = (values) => {
        if (!values.length) return null;
        const sorted = [...values].sort((a, b) => a - b);
        const idx = Math.floor(sorted.length / 2);
        return Number(sorted[idx].toFixed(2));
    };

    return {
        routeCount: vitalsDoc.routes.length,
        medianOfRouteMedians: {
            LCP: med(byMetric.LCP),
            INP: med(byMetric.INP),
            CLS: med(byMetric.CLS),
            TTFB: med(byMetric.TTFB),
        },
    };
}

function buildRecommendations({ topChunks, topRoutes, totalClientJsBytes, baselineBundleBytes }) {
    const recommendations = [];

    const largestChunk = topChunks[0];
    if (largestChunk && largestChunk.bytes > 250 * 1024) {
        recommendations.push(
            `Largest client chunk is ${toKb(largestChunk.bytes)}KB (${largestChunk.file}). Split with dynamic import or move logic to Server Components.`
        );
    }

    if (totalClientJsBytes > 1200 * 1024) {
        recommendations.push(
            `Total client JS is ${toKb(totalClientJsBytes)}KB. Prioritize reducing use client boundaries and deferring admin-only modules.`
        );
    }

    const heaviestRoute = topRoutes[0];
    if (heaviestRoute && heaviestRoute.bytes > 300 * 1024) {
        recommendations.push(
            `Heaviest route bundle is ${heaviestRoute.route} at ${heaviestRoute.kb}KB. Review route-level dynamic imports and suspense boundaries.`
        );
    }

    if (Number.isFinite(baselineBundleBytes) && baselineBundleBytes > 0) {
        const delta = pctDelta(baselineBundleBytes, totalClientJsBytes);
        if (delta !== null && delta > 0) {
            recommendations.push(
                `Client JS increased by ${delta}%. Inspect newly introduced client-only dependencies before release.`
            );
        }
    }

    if (recommendations.length === 0) {
        recommendations.push('Current build is within configured thresholds. Continue tracking trend in CI.');
    }

    return recommendations;
}

async function main() {
    const args = parseArgs(process.argv.slice(2));
    const chunkSummary = await computeChunkSizes(args.nextDir);
    const chunkSizesMap = new Map(chunkSummary.allChunks.map((entry) => [entry.file, entry.bytes]));
    const topRoutes = await computeRouteSizes(args.nextDir, chunkSizesMap);

    const baselineBundle = args.baselineBundle ? await maybeReadJson(args.baselineBundle) : null;
    const currentBundle = args.currentBundle ? await maybeReadJson(args.currentBundle) : null;

    const baselineVitalsDoc = args.baselineVitals ? await maybeReadJson(args.baselineVitals) : null;
    const currentVitalsDoc = args.currentVitals ? await maybeReadJson(args.currentVitals) : null;

    const baselineBundleBytes =
        baselineBundle?.totalClientJsBytes ?? baselineBundle?.summary?.totalClientJsBytes ?? null;
    const currentBundleBytesFromArg =
        currentBundle?.totalClientJsBytes ?? currentBundle?.summary?.totalClientJsBytes ?? null;

    const totalClientJsBytes =
        Number.isFinite(currentBundleBytesFromArg) && currentBundleBytesFromArg > 0
            ? currentBundleBytesFromArg
            : chunkSummary.totalClientJsBytes;

    const recommendations = buildRecommendations({
        topChunks: chunkSummary.topChunks,
        topRoutes,
        totalClientJsBytes,
        baselineBundleBytes,
    });

    const summary = {
        schemaVersion: '1.0.0',
        generatedAt: new Date().toISOString(),
        summary: {
            totalClientJsBytes,
            totalClientJsKb: toKb(totalClientJsBytes),
            baselineClientJsBytes: baselineBundleBytes,
            baselineDeltaPercent: pctDelta(baselineBundleBytes, totalClientJsBytes),
        },
        topChunks: chunkSummary.topChunks.slice(0, 10).map((item) => ({
            ...item,
            kb: toKb(item.bytes),
        })),
        topRoutes,
        vitals: {
            baseline: summarizeVitals(baselineVitalsDoc),
            current: summarizeVitals(currentVitalsDoc),
        },
        recommendations,
    };

    await fs.mkdir(path.dirname(args.out), { recursive: true });
    await fs.writeFile(args.out, `${JSON.stringify(summary, null, 2)}\n`, 'utf8');
    process.stdout.write(`${JSON.stringify(summary, null, 2)}\n`);
}

main().catch((error) => {
    process.stderr.write(`${error instanceof Error ? error.stack : String(error)}\n`);
    process.exitCode = 1;
});
