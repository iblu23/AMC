#!/usr/bin/env node

import fs from 'node:fs/promises';
import process from 'node:process';

function parseArgs(argv) {
    const args = {
        baseline: '',
        current: '',
        thresholdPercent: 10,
    };

    for (let index = 0; index < argv.length; index += 1) {
        const arg = argv[index];
        const next = argv[index + 1];

        if (arg === '--baseline' && next) {
            args.baseline = next;
            index += 1;
        } else if (arg === '--current' && next) {
            args.current = next;
            index += 1;
        } else if (arg === '--threshold-percent' && next) {
            args.thresholdPercent = Number.parseFloat(next);
            index += 1;
        }
    }

    if (!args.baseline || !args.current) {
        throw new Error('Usage: --baseline <file> --current <file> [--threshold-percent 10]');
    }

    if (!Number.isFinite(args.thresholdPercent) || args.thresholdPercent < 0) {
        throw new Error('--threshold-percent must be a non-negative number');
    }

    return args;
}

async function readJson(filePath) {
    return JSON.parse(await fs.readFile(filePath, 'utf8'));
}

function routeMap(document) {
    return new Map((document.routes || []).map((route) => [route.route, route]));
}

function deltaPercent(before, after) {
    if (!Number.isFinite(before) || before === 0 || !Number.isFinite(after)) {
        return null;
    }

    return Number((((after - before) / before) * 100).toFixed(2));
}

function compareMetric(beforeRoute, afterRoute, metricName, thresholdPercent) {
    const beforeValue = beforeRoute?.aggregate?.[metricName]?.median ?? null;
    const afterValue = afterRoute?.aggregate?.[metricName]?.median ?? null;
    const delta = deltaPercent(beforeValue, afterValue);
    const regressed = delta !== null && delta > thresholdPercent;

    return {
        metricName,
        beforeMedian: beforeValue,
        afterMedian: afterValue,
        deltaPercent: delta,
        regressed,
    };
}

async function main() {
    const args = parseArgs(process.argv.slice(2));
    const baseline = await readJson(args.baseline);
    const current = await readJson(args.current);
    const beforeRoutes = routeMap(baseline);
    const afterRoutes = routeMap(current);
    const metrics = ['FCP', 'LCP', 'CLS', 'INP', 'TTFB', 'domCompleteMs', 'longTaskTotalMs'];
    const routes = Array.from(new Set([...beforeRoutes.keys(), ...afterRoutes.keys()])).sort();

    const comparisons = routes.map((route) => {
        const beforeRoute = beforeRoutes.get(route);
        const afterRoute = afterRoutes.get(route);
        return {
            route,
            metrics: metrics.map((metricName) =>
                compareMetric(beforeRoute, afterRoute, metricName, args.thresholdPercent)
            ),
        };
    });

    const regressions = comparisons.flatMap((entry) =>
        entry.metrics
            .filter((metric) => metric.regressed)
            .map((metric) => ({ route: entry.route, ...metric }))
    );

    const result = {
        schemaVersion: '1.0.0',
        comparedAt: new Date().toISOString(),
        thresholdPercent: args.thresholdPercent,
        baselineFile: args.baseline,
        currentFile: args.current,
        regressions,
        routes: comparisons,
    };

    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);

    if (regressions.length > 0) {
        process.exitCode = 1;
    }
}

main().catch((error) => {
    process.stderr.write(`${error instanceof Error ? error.stack : String(error)}\n`);
    process.exitCode = 1;
});
