import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { hashContent, buildCasKey, resolveOutputPath } from '../lib/cas.mjs';

/**
 * @param {Buffer} content
 * @param {string} type
 * @param {string} profile
 * @param {string} ext
 * @param {import('../lib/contracts.mjs').WorkerContext} ctx
 */
export async function emitVariant(content, type, profile, ext, ctx) {
    const outputHash = hashContent(content, {
        algorithm: ctx.hashAlgorithm,
        salt: `${type}:${profile}:${ctx.configHash}:${ctx.toolchainFingerprint}`,
    });

    const casKey = buildCasKey({ type, hash: outputHash, ext });
    const outputPath = resolveOutputPath(ctx.outDir, casKey);

    if (!ctx.dryRun) {
        await mkdir(path.dirname(outputPath), { recursive: true });
        await writeFile(outputPath, content);
    }

    return {
        outputPath,
        outputHash,
        optimizedSize: content.byteLength,
    };
}

/**
 * @param {string} command
 * @param {string[]} args
 * @param {{ cwd?: string, allowFailure?: boolean }} [opts]
 */
export function runCommand(command, args, opts = {}) {
    return new Promise((resolve, reject) => {
        const child = spawn(command, args, {
            cwd: opts.cwd,
            stdio: ['ignore', 'pipe', 'pipe'],
            shell: false,
        });

        let stdout = '';
        let stderr = '';
        child.stdout.on('data', (chunk) => {
            stdout += chunk.toString();
        });
        child.stderr.on('data', (chunk) => {
            stderr += chunk.toString();
        });

        child.on('error', (error) => {
            if (opts.allowFailure) {
                resolve({ code: 1, stdout, stderr: String(error) });
                return;
            }
            reject(error);
        });

        child.on('close', (code) => {
            if (code !== 0 && !opts.allowFailure) {
                reject(
                    new Error(`Command failed (${command} ${args.join(' ')}): ${stderr || stdout}`)
                );
                return;
            }
            resolve({ code: code ?? 0, stdout, stderr });
        });
    });
}

/**
 * @param {string} command
 * @param {string[]} args
 */
export async function getToolVersion(command, args = ['--version']) {
    const result = await runCommand(command, args, { allowFailure: true });
    if (result.code !== 0) return 'unavailable';
    return (result.stdout || result.stderr || 'unknown').trim().split('\n')[0].slice(0, 120);
}
