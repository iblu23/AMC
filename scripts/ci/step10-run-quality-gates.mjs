#!/usr/bin/env node
import { spawnSync } from 'node:child_process';

const args = new Set(process.argv.slice(2));
const isCI = args.has('--ci');
const skipVisual = args.has('--skip-visual');
const skipAccessibility = args.has('--skip-accessibility');

const commands = [
    ['npm', ['run', 'lint']],
    ['npm', ['run', 'typecheck']],
    ['npm', ['run', 'tokens:validate']],
    ['npm', ['run', 'primitives:validate']],
    ['npm', ['run', 'test:coverage']],
    ['npm', ['run', 'check:bundle:ci']],
    ['npm', ['run', 'build']],
];

if (!skipVisual) {
    commands.push([
        'npx',
        ['playwright', 'test', 'tests/desktop-visual-regression.spec.ts', '--reporter=line'],
    ]);
}

if (!skipAccessibility) {
    commands.push([
        'npx',
        ['playwright', 'test', 'tests/accessibility-smoke.spec.ts', '--reporter=line'],
    ]);
}

let failed = false;

for (const [cmd, cmdArgs] of commands) {
    const label = [cmd, ...cmdArgs].join(' ');
    console.log(`\\n[step10] running: ${label}`);

    const result = spawnSync(cmd, cmdArgs, {
        stdio: 'inherit',
        env: {
            ...process.env,
            CI: isCI ? 'true' : process.env.CI,
        },
    });

    if (result.status !== 0) {
        failed = true;
        console.error(`\\n[step10] failed: ${label}`);
        break;
    }
}

if (failed) {
    process.exit(1);
}

console.log('\\n[step10] all quality gates passed.');
