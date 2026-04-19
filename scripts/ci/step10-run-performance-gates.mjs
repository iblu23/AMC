#!/usr/bin/env node
import { spawnSync } from 'node:child_process';

const args = new Set(process.argv.slice(2));
const isCI = args.has('--ci');
const stageArg = [...args].find((arg) => arg.startsWith('--stage='));
const stage = stageArg ? stageArg.slice('--stage='.length) : 'default';

const commands = [
    ['npm', ['run', 'check:bundle:ci']],
    ['npm', ['run', 'perf:check', '--', `--stage=${stage}`]],
    ['npm', ['run', 'perf:report', '--', `--stage=${stage}`]],
];

function notifyRollback(message) {
    const result = spawnSync('bash', ['scripts/notify-rollback.sh', message], {
        stdio: 'inherit',
        env: process.env,
    });

    if (result.status !== 0) {
        console.warn('[step10-perf] rollback notifier failed to execute.');
    }
}

let failed = false;
let failedLabel = '';

for (const [cmd, cmdArgs] of commands) {
    const label = [cmd, ...cmdArgs].join(' ');
    console.log(`\n[step10-perf] running: ${label}`);

    const result = spawnSync(cmd, cmdArgs, {
        stdio: 'inherit',
        env: {
            ...process.env,
            CI: isCI ? 'true' : process.env.CI,
        },
    });

    if (result.status !== 0) {
        failed = true;
        failedLabel = label;
        console.error(`\n[step10-perf] failed: ${label}`);
        break;
    }
}

if (failed) {
    if (stage.startsWith('canary') || stage === 'rollback') {
        notifyRollback(`Performance gate failure in stage ${stage}: ${failedLabel}`);
    }
    process.exit(1);
}

console.log(`\n[step10-perf] performance gates passed for stage ${stage}.`);
