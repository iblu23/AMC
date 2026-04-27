#!/usr/bin/env node
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const LIGHTHOUSE_DIR = '.lighthouseci';
const MAX_TBT_MS = Number(process.env.CENNIK_MAX_TBT_MS ?? 200);
const MAX_LONG_TASKS = Number(process.env.CENNIK_MAX_LONG_TASKS ?? 8);
const MAX_LONGEST_TASK_MS = Number(process.env.CENNIK_MAX_LONGEST_TASK_MS ?? 100);
const MAX_INP_MS = Number(process.env.CENNIK_MAX_INP_MS ?? 220);

function latestLhrJsonPath() {
    const files = readdirSync(LIGHTHOUSE_DIR)
        .filter((name) => name.startsWith('lhr-') && name.endsWith('.json'))
        .sort();
    if (files.length === 0) {
        throw new Error('No Lighthouse report JSON files found in .lighthouseci.');
    }
    return join(LIGHTHOUSE_DIR, files[files.length - 1]);
}

function round(value) {
    return Math.round((value ?? 0) * 100) / 100;
}

const reportPath = latestLhrJsonPath();
const report = JSON.parse(readFileSync(reportPath, 'utf8'));
const audits = report.audits ?? {};

const tbt = audits['total-blocking-time']?.numericValue ?? 0;
const inp = audits['interaction-to-next-paint']?.numericValue ?? 0;
const longTasks = audits['long-tasks']?.details?.items ?? [];
const longestTask = longTasks.reduce((max, task) => Math.max(max, task.duration ?? 0), 0);

const summary = {
    reportPath,
    tbtMs: round(tbt),
    inpMs: round(inp),
    longTasks: longTasks.length,
    longestTaskMs: round(longestTask),
};

console.log('Cennik main-thread check:', summary);

const failures = [];
if (tbt > MAX_TBT_MS) failures.push(`TBT ${round(tbt)}ms exceeds ${MAX_TBT_MS}ms`);
if (inp > 0 && inp > MAX_INP_MS) failures.push(`INP ${round(inp)}ms exceeds ${MAX_INP_MS}ms`);
if (longTasks.length > MAX_LONG_TASKS) {
    failures.push(`Long tasks ${longTasks.length} exceeds ${MAX_LONG_TASKS}`);
}
if (longestTask > MAX_LONGEST_TASK_MS) {
    failures.push(`Longest task ${round(longestTask)}ms exceeds ${MAX_LONGEST_TASK_MS}ms`);
}

if (failures.length > 0) {
    console.error('\nPerformance gate failed:');
    for (const failure of failures) {
        console.error(`- ${failure}`);
    }
    process.exit(1);
}

console.log('Performance gate passed.');
