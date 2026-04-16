#!/usr/bin/env node
/* global window, document */

import fs from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { chromium, devices } from 'playwright';

const DEFAULT_ROUTES = ['/', '/services', '/contact'];
const DEFAULT_OUTPUT_DIR = '.baseline-snapshots';

function parseArgs(argv) {
    const args = {
        baseUrl: 'http://127.0.0.1:3000',
        routes: [...DEFAULT_ROUTES],
        output: '',
        iterations: 3,
        device: 'desktop',
        waitMs: 1500,
        flowFile: '',
        release: '',
        commitSha: process.env.VERCEL_GIT_COMMIT_SHA || process.env.GIT_COMMIT_SHA || '',
    };

    for (let index = 0; index < argv.length; index += 1) {
        const arg = argv[index];
        const next = argv[index + 1];

        if (arg === '--base-url' && next) {
            args.baseUrl = next;
            index += 1;
        } else if (arg === '--routes' && next) {
            args.routes = next
                .split(',')
                .map((value) => value.trim())
                .filter(Boolean);
            index += 1;
        } else if (arg === '--output' && next) {
            args.output = next;
            index += 1;
        } else if (arg === '--iterations' && next) {
            args.iterations = Number.parseInt(next, 10);
            index += 1;
        } else if (arg === '--device' && next) {
            args.device = next;
            index += 1;
        } else if (arg === '--wait-ms' && next) {
            args.waitMs = Number.parseInt(next, 10);
            index += 1;
        } else if (arg === '--flow-file' && next) {
            args.flowFile = next;
            index += 1;
        } else if (arg === '--release' && next) {
            args.release = next;
            index += 1;
        }
    }

    if (!Number.isFinite(args.iterations) || args.iterations < 1) {
        throw new Error('--iterations must be a positive integer');
    }

    if (!Number.isFinite(args.waitMs) || args.waitMs < 0) {
        throw new Error('--wait-ms must be a non-negative integer');
    }

    return args;
}

async function readFlow(flowFile, routes) {
    if (!flowFile) {
        return routes.map((route) => ({ name: route, route, actions: [] }));
    }

    const raw = await fs.readFile(flowFile, 'utf8');
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
        throw new Error('Flow file must be a non-empty JSON array');
    }

    return parsed.map((entry) => ({
        name: typeof entry.name === 'string' ? entry.name : entry.route,
        route: entry.route,
        actions: Array.isArray(entry.actions) ? entry.actions : [],
    }));
}

function resolveDevice(device) {
    if (device === 'mobile') {
        return { ...devices['Pixel 7'] };
    }

    if (device === 'tablet') {
        return { ...devices['iPad (gen 7)'] };
    }

    return {
        viewport: { width: 1440, height: 960 },
        userAgent:
            'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36',
        deviceScaleFactor: 1,
        isMobile: false,
        hasTouch: false,
    };
}

function normalizeNumber(value) {
    return Number.isFinite(value) ? Number(value.toFixed(2)) : null;
}

function summarize(values) {
    const numbers = values
        .filter((value) => Number.isFinite(value))
        .sort((left, right) => left - right);
    if (numbers.length === 0) {
        return null;
    }

    const pick = (ratio) => {
        const index = Math.min(
            numbers.length - 1,
            Math.max(0, Math.floor((numbers.length - 1) * ratio))
        );
        return normalizeNumber(numbers[index]);
    };

    const sum = numbers.reduce((total, value) => total + value, 0);

    return {
        min: normalizeNumber(numbers[0]),
        median: pick(0.5),
        p75: pick(0.75),
        max: normalizeNumber(numbers[numbers.length - 1]),
        mean: normalizeNumber(sum / numbers.length),
    };
}

async function installObservers(page) {
    await page.addInitScript(() => {
        window.__amcPerf = {
            metrics: {},
            clsValue: 0,
            inpValue: 0,
            longTasks: [],
        };

        const storeMetric = (name, value) => {
            if (!Number.isFinite(value)) return;
            window.__amcPerf.metrics[name] = value;
        };

        const supported = window.PerformanceObserver?.supportedEntryTypes ?? [];

        if (supported.includes('paint')) {
            const observer = new PerformanceObserver((list) => {
                for (const entry of list.getEntries()) {
                    if (entry.name === 'first-contentful-paint') {
                        storeMetric('FCP', entry.startTime);
                    }
                }
            });
            observer.observe({ type: 'paint', buffered: true });
        }

        if (supported.includes('largest-contentful-paint')) {
            let lastEntry = null;
            const observer = new PerformanceObserver((list) => {
                const entries = list.getEntries();
                lastEntry = entries[entries.length - 1] ?? lastEntry;
            });
            observer.observe({ type: 'largest-contentful-paint', buffered: true });

            const flush = () => {
                if (lastEntry) {
                    storeMetric('LCP', lastEntry.startTime);
                }
            };

            window.addEventListener('visibilitychange', () => {
                if (document.visibilityState === 'hidden') flush();
            });
            window.addEventListener('pagehide', flush);
        }

        if (supported.includes('layout-shift')) {
            let clsValue = 0;
            let sessionValue = 0;
            let sessionEntries = [];
            const observer = new PerformanceObserver((list) => {
                for (const entry of list.getEntries()) {
                    if (entry.hadRecentInput) continue;
                    const first = sessionEntries[0];
                    const last = sessionEntries[sessionEntries.length - 1];

                    if (
                        sessionValue > 0 &&
                        first &&
                        last &&
                        entry.startTime - last.startTime < 1000 &&
                        entry.startTime - first.startTime < 5000
                    ) {
                        sessionValue += entry.value;
                        sessionEntries.push(entry);
                    } else {
                        sessionValue = entry.value;
                        sessionEntries = [entry];
                    }

                    if (sessionValue > clsValue) {
                        clsValue = sessionValue;
                        window.__amcPerf.clsValue = clsValue;
                    }
                }
            });
            observer.observe({ type: 'layout-shift', buffered: true });
        }

        if (supported.includes('event')) {
            const observer = new PerformanceObserver((list) => {
                for (const entry of list.getEntries()) {
                    if (entry.duration > (window.__amcPerf.inpValue || 0)) {
                        window.__amcPerf.inpValue = entry.duration;
                    }
                }
            });
            observer.observe({ type: 'event', buffered: true, durationThreshold: 40 });
        }

        if (supported.includes('longtask')) {
            const observer = new PerformanceObserver((list) => {
                for (const entry of list.getEntries()) {
                    window.__amcPerf.longTasks.push(entry.duration);
                }
            });
            observer.observe({ type: 'longtask', buffered: true });
        }
    });
}

async function runActions(page, actions) {
    for (const action of actions) {
        if (!action || typeof action !== 'object') continue;

        if (action.type === 'click' && typeof action.selector === 'string') {
            await page.locator(action.selector).first().click();
        }

        if (action.type === 'wait' && Number.isFinite(action.ms)) {
            await page.waitForTimeout(action.ms);
        }
    }
}

async function captureSnapshot(page, routeName, routePath, iteration) {
    return page.evaluate(
        ({ routeNameValue, routePathValue, iterationValue }) => {
            const perf = window.performance;
            const navEntry = perf.getEntriesByType('navigation')[0];
            const state = window.__amcPerf || {
                metrics: {},
                clsValue: 0,
                inpValue: 0,
                longTasks: [],
            };
            const metrics = state.metrics || {};

            const ttfb = navEntry ? navEntry.responseStart - navEntry.startTime : null;
            const domComplete = navEntry ? navEntry.domComplete - navEntry.startTime : null;

            return {
                routeName: routeNameValue,
                routePath: routePathValue,
                iteration: iterationValue,
                timestampUnixMs: Date.now(),
                metrics: {
                    FCP: metrics.FCP ?? null,
                    LCP: metrics.LCP ?? null,
                    CLS: state.clsValue ?? null,
                    INP: state.inpValue ?? null,
                    TTFB: ttfb,
                    domCompleteMs: domComplete,
                    longTaskCount: Array.isArray(state.longTasks) ? state.longTasks.length : 0,
                    longTaskTotalMs: Array.isArray(state.longTasks)
                        ? state.longTasks.reduce((total, value) => total + value, 0)
                        : 0,
                },
                viewport: {
                    width: window.innerWidth,
                    height: window.innerHeight,
                    devicePixelRatio: window.devicePixelRatio,
                },
                userAgent: navigator.userAgent,
            };
        },
        { routeNameValue: routeName, routePathValue: routePath, iterationValue: iteration }
    );
}

async function ensureOutputPath(outputPath) {
    if (outputPath) {
        await fs.mkdir(path.dirname(outputPath), { recursive: true });
        return outputPath;
    }

    await fs.mkdir(DEFAULT_OUTPUT_DIR, { recursive: true });
    return path.join(
        DEFAULT_OUTPUT_DIR,
        `baseline-${new Date().toISOString().replace(/[:.]/g, '-')}.json`
    );
}

function aggregateByRoute(samples) {
    const routes = new Map();

    for (const sample of samples) {
        const entry = routes.get(sample.routePath) || {
            route: sample.routePath,
            routeName: sample.routeName,
            samples: [],
        };
        entry.samples.push(sample);
        routes.set(sample.routePath, entry);
    }

    return Array.from(routes.values())
        .map((entry) => {
            const aggregate = {};
            for (const metricName of [
                'FCP',
                'LCP',
                'CLS',
                'INP',
                'TTFB',
                'domCompleteMs',
                'longTaskCount',
                'longTaskTotalMs',
            ]) {
                aggregate[metricName] = summarize(
                    entry.samples.map((sample) => sample.metrics[metricName])
                );
            }

            return {
                route: entry.route,
                routeName: entry.routeName,
                sampleCount: entry.samples.length,
                aggregate,
                samples: entry.samples.map((sample) => ({
                    iteration: sample.iteration,
                    timestampUnixMs: sample.timestampUnixMs,
                    metrics: Object.fromEntries(
                        Object.entries(sample.metrics).map(([key, value]) => [
                            key,
                            normalizeNumber(value),
                        ])
                    ),
                })),
            };
        })
        .sort((left, right) => left.route.localeCompare(right.route));
}

async function main() {
    const args = parseArgs(process.argv.slice(2));
    const flow = await readFlow(args.flowFile, args.routes);
    const browser = await chromium.launch({ headless: true });
    const samples = [];

    try {
        for (let iteration = 1; iteration <= args.iterations; iteration += 1) {
            const context = await browser.newContext({
                ...resolveDevice(args.device),
                reducedMotion: 'reduce',
                serviceWorkers: 'block',
            });

            const page = await context.newPage();
            await installObservers(page);

            for (const step of flow) {
                const targetUrl = new URL(step.route, args.baseUrl).toString();
                await page.goto(targetUrl, { waitUntil: 'networkidle' });
                await runActions(page, step.actions);
                await page.waitForTimeout(args.waitMs);
                const snapshot = await captureSnapshot(page, step.name, step.route, iteration);
                samples.push(snapshot);
            }

            await context.close();
        }
    } finally {
        await browser.close();
    }

    const baselineRunId = `baseline-${new Date().toISOString().replace(/[:.]/g, '-')}`;
    const outputPath = await ensureOutputPath(args.output);
    const result = {
        schemaVersion: '1.0.0',
        baselineRunId,
        generatedAt: new Date().toISOString(),
        baseUrl: args.baseUrl,
        devicePreset: args.device,
        iterations: args.iterations,
        waitMs: args.waitMs,
        release: args.release || null,
        commitSha: args.commitSha || null,
        flow,
        routes: aggregateByRoute(samples),
    };

    await fs.writeFile(outputPath, `${JSON.stringify(result, null, 2)}\n`, 'utf8');
    process.stdout.write(`Baseline written to ${outputPath}\n`);
}

main().catch((error) => {
    process.stderr.write(`${error instanceof Error ? error.stack : String(error)}\n`);
    process.exitCode = 1;
});
