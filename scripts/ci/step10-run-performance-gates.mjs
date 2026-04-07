#!/usr/bin/env node
import { spawnSync } from 'node:child_process';

const args = new Set(process.argv.slice(2));
const isCI = args.has('--ci');

const commands = [['npm', ['run', 'check:bundle:ci']]];

let failed = false;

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
        console.error(`\n[step10-perf] failed: ${label}`);
        break;
    }
}

if (failed) {
    process.exit(1);
}

console.log('\n[step10-perf] bundle performance gate passed.');
console.log('[step10-perf] route-level Lighthouse budgets are enforced by workflow matrix stages.');
