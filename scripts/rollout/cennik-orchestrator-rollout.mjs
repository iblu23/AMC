#!/usr/bin/env node
/**
 * Performance Orchestrator — /cennik rollout controller
 *
 * Drives the Phase 6 phased rollout by updating the relevant Vercel
 * environment variables through the `vercel` CLI. Supports the canonical
 * canary stages (0 → 5 → 25 → 50 → 100) plus `force-on` / `force-off`
 * emergency overrides and a `status` query against the live stats
 * endpoint.
 *
 * Usage:
 *   node scripts/rollout/cennik-orchestrator-rollout.mjs stage <0|5|25|50|100>
 *   node scripts/rollout/cennik-orchestrator-rollout.mjs force-on
 *   node scripts/rollout/cennik-orchestrator-rollout.mjs force-off
 *   node scripts/rollout/cennik-orchestrator-rollout.mjs clear-override
 *   node scripts/rollout/cennik-orchestrator-rollout.mjs rotate-salt
 *   node scripts/rollout/cennik-orchestrator-rollout.mjs status \
 *     --url=https://artmedicalcenter.com --token=$INTERNAL_METRICS_TOKEN
 *   node scripts/rollout/cennik-orchestrator-rollout.mjs plan-dry-run
 *
 * Environment flags:
 *   VERCEL_PROJECT  — vercel project id/name (optional; uses linked project otherwise)
 *   VERCEL_TEAM     — vercel team slug/id    (optional)
 *   ROLLOUT_DRY_RUN — when set to `1`, prints commands instead of running them
 *
 * This script never exits successfully on partial application — if the
 * Vercel CLI is missing or fails, we surface the error and exit(1) so
 * the rollout pipeline (or an operator running the command manually)
 * knows to investigate.
 */

import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import process from 'node:process';

const STAGES = new Set([0, 5, 25, 50, 100]);
const TARGET_ENVIRONMENTS = ['production', 'preview']; // staging belongs to "preview" on Vercel

function log(line, extra) {
    if (extra === undefined) {
        console.log(`[rollout] ${line}`);
    } else {
        console.log(`[rollout] ${line}`, extra);
    }
}

function die(message, code = 1) {
    console.error(`[rollout] ERROR: ${message}`);
    process.exit(code);
}

function parseArgs(argv) {
    const [, , rawCommand, ...rest] = argv;
    if (!rawCommand) {
        die('missing command. See --help for usage.');
    }

    const options = {};
    const positional = [];
    for (const token of rest) {
        if (token.startsWith('--')) {
            const [key, value] = token.slice(2).split('=');
            options[key] = value ?? true;
        } else {
            positional.push(token);
        }
    }

    return { command: rawCommand, positional, options };
}

function vercelArgsBase() {
    const args = [];
    if (process.env.VERCEL_TEAM) {
        args.push('--scope', process.env.VERCEL_TEAM);
    }
    if (process.env.VERCEL_PROJECT) {
        args.push('--project', process.env.VERCEL_PROJECT);
    }
    return args;
}

function runVercel(vercelArgs) {
    const isDryRun = process.env.ROLLOUT_DRY_RUN === '1';
    const printable = ['vercel', ...vercelArgsBase(), ...vercelArgs].join(' ');

    if (isDryRun) {
        log(`[dry-run] ${printable}`);
        return '';
    }

    log(`$ ${printable}`);
    try {
        return execFileSync('vercel', [...vercelArgsBase(), ...vercelArgs], {
            stdio: ['ignore', 'pipe', 'inherit'],
            encoding: 'utf8',
        }).trim();
    } catch (error) {
        die(`vercel command failed: ${error.message || String(error)}`);
        return '';
    }
}

/**
 * Write an env var across every target environment. Vercel's `env add`
 * prompts interactively, so we pipe the value via stdin. Setting an
 * already-existing var is performed via `env rm` + `env add`.
 */
function setEnvVariable(name, value) {
    for (const env of TARGET_ENVIRONMENTS) {
        if (process.env.ROLLOUT_DRY_RUN === '1') {
            log(`[dry-run] vercel env rm ${name} ${env} -y`);
            log(`[dry-run] printf '%s' ${JSON.stringify(value)} | vercel env add ${name} ${env}`);
            continue;
        }

        try {
            execFileSync('vercel', [...vercelArgsBase(), 'env', 'rm', name, env, '-y'], {
                stdio: 'inherit',
            });
        } catch {
            // Missing env var is fine — `env add` will create it.
        }

        try {
            execFileSync('vercel', [...vercelArgsBase(), 'env', 'add', name, env], {
                input: `${value}\n`,
                stdio: ['pipe', 'inherit', 'inherit'],
            });
        } catch (error) {
            die(`vercel env add ${name} ${env} failed: ${error.message || String(error)}`);
        }
    }
}

function removeEnvVariable(name) {
    for (const env of TARGET_ENVIRONMENTS) {
        if (process.env.ROLLOUT_DRY_RUN === '1') {
            log(`[dry-run] vercel env rm ${name} ${env} -y`);
            continue;
        }

        try {
            execFileSync('vercel', [...vercelArgsBase(), 'env', 'rm', name, env, '-y'], {
                stdio: 'inherit',
            });
        } catch {
            // Already missing — not fatal.
        }
    }
}

async function commandStage(positional) {
    const percentArg = Number(positional[0]);
    if (!Number.isFinite(percentArg) || !STAGES.has(percentArg)) {
        die(`stage must be one of ${Array.from(STAGES).join(', ')} (got ${positional[0]})`);
    }

    log(`Applying ORCHESTRATOR_ROLLOUT_PERCENT=${percentArg} to Production + Preview…`);
    setEnvVariable('ORCHESTRATOR_ROLLOUT_PERCENT', String(percentArg));

    // Clear any stale override so the percentage actually takes effect.
    removeEnvVariable('ORCHESTRATOR_ROLLOUT_OVERRIDE');

    log(`✓ Stage ${percentArg}% applied. Trigger a redeploy so edge replicas pick it up.`);
    log('  vercel --prod --yes    # promote the latest main build');
}

async function commandForce(decision) {
    log(`Applying ORCHESTRATOR_ROLLOUT_OVERRIDE=${decision} to Production + Preview…`);
    setEnvVariable('ORCHESTRATOR_ROLLOUT_OVERRIDE', decision);
    log(`✓ Override ${decision} applied. Redeploy to take effect immediately.`);
    log('  Remember to run "clear-override" once the incident is resolved.');
}

async function commandClearOverride() {
    log('Clearing ORCHESTRATOR_ROLLOUT_OVERRIDE from Production + Preview…');
    removeEnvVariable('ORCHESTRATOR_ROLLOUT_OVERRIDE');
    log('✓ Override cleared; rollout percent now takes effect again.');
}

async function commandRotateSalt() {
    const next = randomUUID();
    log(`Rotating ORCHESTRATOR_ROLLOUT_SALT → ${next.slice(0, 8)}…`);
    setEnvVariable('ORCHESTRATOR_ROLLOUT_SALT', next);
    log('✓ Salt rotated. Existing buckets will re-shuffle on next deploy.');
}

async function commandStatus(options) {
    const url = options.url;
    if (!url) {
        die('status requires --url=https://...');
    }
    const token = options.token;

    log(`GET ${url}/api/internal/cennik-cache-stats`);
    try {
        const response = await fetch(`${url}/api/internal/cennik-cache-stats`, {
            headers: token
                ? { 'x-internal-token': token }
                : undefined,
        });
        if (!response.ok) {
            die(`stats endpoint returned ${response.status}`);
        }
        const payload = await response.json();
        const rollout = payload.data?.rollout;
        const orchestration = payload.data?.orchestration;

        log(
            `rollout ratio: orchestrator=${rollout?.orchestratorCount ?? 'n/a'} ` +
                `legacy=${rollout?.legacyCount ?? 'n/a'} ` +
                `orchestratorRatio=${(rollout?.orchestratorRatio ?? 0).toFixed(4)}`
        );
        log(
            `orchestration: invocations=${orchestration?.invocations ?? 'n/a'} ` +
                `fullySuccessfulRatio=${(orchestration?.fullySuccessfulRatio ?? 0).toFixed(4)} ` +
                `meanDurationMs=${orchestration?.meanDurationMs ?? 'n/a'} ` +
                `maxDurationMs=${orchestration?.maxDurationMs ?? 'n/a'}`
        );
    } catch (error) {
        die(`status fetch failed: ${error.message || String(error)}`);
    }
}

async function commandPlanDryRun() {
    log('Phase 6 canary plan (see PERFORMANCE_ORCHESTRATOR_ROLLOUT_PLAN.md for gates):');
    log('  1. stage 0    — deploy code; verify fullySuccessfulRatio ≥ 0.95 on staging');
    log('  2. stage 5    — 2h soak; watch cennik.rollout + cennik.tier error count');
    log('  3. stage 25   — 4h soak; reassert Core Web Vitals budgets');
    log('  4. stage 50   — 8h soak; confirm cache hit ratios hit Phase 5 targets');
    log('  5. stage 100  — 24h soak; close ticket, remove legacy fetcher in next release');
    log('');
    log('Emergency rollback:');
    log('  node scripts/rollout/cennik-orchestrator-rollout.mjs force-off && vercel --prod --yes');
    log('');
    log('Run this script with a specific command to actually touch Vercel env vars.');
}

function printHelp() {
    console.log(`Performance Orchestrator rollout controller

Commands:
  stage <0|5|25|50|100>   Set ORCHESTRATOR_ROLLOUT_PERCENT to the given stage
                          and clear any stale override.
  force-on                Set ORCHESTRATOR_ROLLOUT_OVERRIDE=on.
  force-off               Set ORCHESTRATOR_ROLLOUT_OVERRIDE=off (emergency
                          rollback to the legacy path).
  clear-override          Remove ORCHESTRATOR_ROLLOUT_OVERRIDE so percent
                          takes effect again.
  rotate-salt             Rotate ORCHESTRATOR_ROLLOUT_SALT to re-shuffle
                          the current canary bucket.
  status --url=<url> [--token=<internal-token>]
                          Fetch /api/internal/cennik-cache-stats and print
                          rollout + orchestration aggregates.
  plan-dry-run            Print the canary plan without touching Vercel.

Environment:
  VERCEL_PROJECT  Vercel project id/name   (optional)
  VERCEL_TEAM     Vercel team slug/id      (optional)
  ROLLOUT_DRY_RUN Set to 1 to print commands instead of executing.
`);
}

async function main() {
    const { command, positional, options } = parseArgs(process.argv);

    if (command === '--help' || command === '-h' || command === 'help') {
        printHelp();
        return;
    }

    switch (command) {
        case 'stage':
            await commandStage(positional);
            break;
        case 'force-on':
            await commandForce('on');
            break;
        case 'force-off':
            await commandForce('off');
            break;
        case 'clear-override':
            await commandClearOverride();
            break;
        case 'rotate-salt':
            await commandRotateSalt();
            break;
        case 'status':
            await commandStatus(options);
            break;
        case 'plan-dry-run':
            await commandPlanDryRun();
            break;
        default:
            die(`unknown command: ${command}. Run --help for usage.`);
    }
}

main().catch((error) => {
    die(`unhandled error: ${error.message || String(error)}`);
});
