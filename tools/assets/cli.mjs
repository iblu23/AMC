#!/usr/bin/env node
/* eslint-env node */
import path from 'node:path';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

import { createLogger } from './lib/logger.mjs';
import { loadConfig, resolveConfigPaths, buildConfigHash } from './lib/config.mjs';
import { walkFilesInRoots, readAssetsForRoots, discoverTextFiles } from './lib/fs-utils.mjs';
import { buildManifest, emitManifest } from './lib/manifest.mjs';
import { buildDeleteList, writeDeleteList } from './lib/delete-list.mjs';
import { runAssetAudit, writeAudit } from './lib/analysis.mjs';
import { createImageWorker } from './workers/image-worker.mjs';
import { createGltfWorker } from './workers/gltf-worker.mjs';
import { createTextureWorker } from './workers/texture-worker.mjs';
import { createFontWorker } from './workers/font-worker.mjs';
import { getToolVersion } from './workers/utils.mjs';

async function main() {
    const args = parseArgs(process.argv.slice(2));
    const cwd = process.cwd();
    const defaultConfigPath = path.resolve(currentDir(), 'default.config.json');
    const configPath = path.resolve(cwd, args.config ?? defaultConfigPath);

    const baseConfig = await loadConfig(configPath);
    const config = applyCliOverrides(resolveConfigPaths(baseConfig, cwd), args);
    const logger = createLogger(args.logLevel ?? config.logLevel ?? 'info', {
        json: Boolean(args.jsonLogs ?? config.jsonLogs),
    });
    const command = args.command ?? 'optimize';
    const configHash = buildConfigHash(config);
    const runId = `${new Date().toISOString().replace(/[:.]/g, '-')}-${process.pid}`;
    const gitCommit = await readGitHead('rev-parse', ['--short', 'HEAD']);
    const gitBranch = await readGitHead('rev-parse', ['--abbrev-ref', 'HEAD']);
    const toolchainFingerprint = await buildToolchainFingerprint(config);

    logger.info('asset pipeline started', {
        command,
        configPath,
        runId,
        configHash,
        toolchainFingerprint,
    });

    const workers = [
        createImageWorker(config.workers.imageExtensions),
        createGltfWorker(config.workers.gltfExtensions),
        createTextureWorker(config.workers.textureExtensions),
        createFontWorker(config.workers.fontExtensions),
    ];

    const inputRoots = config.input.map((inputPath) => path.resolve(cwd, inputPath));
    const allFiles = await walkFilesInRoots(inputRoots, [
        'node_modules',
        '.git',
        '.next',
        'public/_optimized',
    ]);
    const assets = await readAssetsForRoots(allFiles, inputRoots);
    const textFiles = await discoverTextFiles(cwd);
    const audit = await runAssetAudit(assets, textFiles, config);

    if (command === 'audit') {
        await writeAudit(config.manifests.audit, audit);
        logger.info('asset audit completed', {
            duplicates: audit.duplicatesDetected,
            unused: audit.unusedDetected,
            oversized: audit.oversizedDetected,
            output: config.manifests.audit,
        });
        if (args.failOnRegression && audit.alerts.some((alert) => alert.severity === 'error')) {
            process.exitCode = 1;
        }
        return;
    }

    /** @type {import('./lib/contracts.mjs').ManifestAssetEntry[]} */
    const entries = [];
    const qualityFailures = [];

    const filteredAssets = assets.filter((asset) => {
        if (args.onlyTypes.length === 0) return true;
        return args.onlyTypes.some((type) => {
            const worker = workers.find((entry) => entry.type === type);
            return Boolean(worker?.canProcess(asset));
        });
    });

    const results = await runWithConcurrency(filteredAssets, config.parallelism, async (asset) => {
        const worker = workers.find((entry) => entry.canProcess(asset));
        if (!worker) return null;
        const processed = await worker.process(asset, {
            logger,
            config,
            outDir: config.output,
            hashAlgorithm: config.hashAlgorithm,
            dryRun: Boolean(args.dryRun),
            force: Boolean(args.force),
            ci: Boolean(args.ci),
            toolchainFingerprint,
            configHash,
            runId,
        });

        const provenancePath = path.join(
            config.manifests.provenanceDir,
            `${processed.sourceHash}.json`
        );
        const provenanceDoc = {
            provenanceVersion: '1.0.0',
            sourceHash: processed.sourceHash,
            sourcePath: processed.sourcePath,
            sourceSize: processed.sourceSize,
            assetType: processed.type,
            configHash,
            toolchainFingerprint,
            runId,
            gitCommit,
            gitBranch,
            createdAt: new Date().toISOString(),
            tools: await detectToolVersions(config),
            variants: processed.variants,
        };

        if (!args.dryRun) {
            await mkdir(config.manifests.provenanceDir, { recursive: true });
            await writeFile(provenancePath, JSON.stringify(provenanceDoc, null, 2) + '\n', 'utf8');
        }

        const originalSize = processed.sourceSize;
        const optimizedSize = processed.variants.reduce(
            (acc, variant) => acc + variant.optimizedSize,
            0
        );
        const savingsPct =
            originalSize > 0
                ? Number((((originalSize - optimizedSize) / originalSize) * 100).toFixed(2))
                : 0;

        const scopedFailures = validateQuality(processed, config);
        qualityFailures.push(...scopedFailures);

        return {
            id: `sha256:${processed.sourceHash}`,
            type: processed.type,
            sourcePath: processed.sourcePath,
            sourceHash: `sha256:${processed.sourceHash}`,
            originalSize,
            variants: processed.variants.map((variant) => ({
                ...variant,
                outputPath: toPosix(path.relative(cwd, variant.outputPath)),
                outputHash: `sha256:${variant.outputHash}`,
                qualityIndicators: {
                    ...variant.qualityIndicators,
                    savingsPct,
                },
            })),
            provenanceRef: toPosix(path.relative(cwd, provenancePath)),
            sourceMeta: processed.meta,
        };
    });

    for (const entry of results) {
        if (entry) entries.push(entry);
    }

    const now = new Date().toISOString();
    const nextManifest = buildManifest({
        generatedAt: now,
        runId,
        configHash,
        toolchainFingerprint,
        dryRun: Boolean(args.dryRun),
        assetsScanned: assets.length,
        duplicatesDetected: audit.duplicatesDetected,
        unusedDetected: audit.unusedDetected,
        oversizedDetected: audit.oversizedDetected,
        assets: entries,
    });
    const previousManifest = await tryReadManifest(config.manifests.assets);
    const deleteList = buildDeleteList(previousManifest, nextManifest);

    if (!args.dryRun) {
        await emitManifest(config.manifests.assets, nextManifest);
        await writeDeleteList(config.manifests.deleteList, deleteList);
        await writeAudit(config.manifests.audit, audit);
    }

    logger.info('asset pipeline finished', {
        processed: entries.length,
        deleteCandidates: deleteList.deleteCandidates.length,
        duplicates: audit.duplicatesDetected,
        unused: audit.unusedDetected,
        oversized: audit.oversizedDetected,
        qualityFailures: qualityFailures.length,
        dryRun: Boolean(args.dryRun),
    });

    if (
        (args.failOnRegression || args.ci) &&
        (qualityFailures.length > 0 || audit.alerts.some((alert) => alert.severity === 'error'))
    ) {
        logger.error('quality or audit regressions detected', {
            qualityFailures,
            auditAlerts: audit.alerts,
        });
        process.exitCode = 1;
    }
}

/**
 * @param {string[]} argv
 */
function parseArgs(argv) {
    const out = {
        command: 'optimize',
        config: null,
        dryRun: false,
        logLevel: null,
        jsonLogs: false,
        failOnRegression: false,
        force: false,
        ci: false,
        input: null,
        output: null,
        quality: null,
        format: null,
        maxWorkers: null,
        onlyTypes: [],
    };

    if (argv[0] && !argv[0].startsWith('--')) {
        out.command = argv[0];
        argv = argv.slice(1);
    }

    for (let i = 0; i < argv.length; i += 1) {
        const token = argv[i];
        if (token === '--config') out.config = argv[++i] ?? null;
        else if (token === '--dry-run') out.dryRun = true;
        else if (token === '--log-level') out.logLevel = argv[++i] ?? null;
        else if (token === '--json-logs') out.jsonLogs = true;
        else if (token === '--fail-on-regression') out.failOnRegression = true;
        else if (token === '--force') out.force = true;
        else if (token === '--ci') out.ci = true;
        else if (token === '--input') out.input = (argv[++i] ?? '').split(',').filter(Boolean);
        else if (token === '--output') out.output = argv[++i] ?? null;
        else if (token === '--quality') out.quality = argv[++i] ?? null;
        else if (token === '--format') out.format = argv[++i] ?? null;
        else if (token === '--max-workers') out.maxWorkers = Number(argv[++i] ?? 0);
        else if (token === '--only-types')
            out.onlyTypes = (argv[++i] ?? '').split(',').filter(Boolean);
    }
    return out;
}

function currentDir() {
    return path.dirname(fileURLToPath(import.meta.url));
}

/**
 * @param {string} p
 */
function toPosix(p) {
    return p.split(path.sep).join('/');
}

/**
 * @param {string} manifestPath
 * @returns {Promise<import('./lib/contracts.mjs').ManifestDoc|null>}
 */
async function tryReadManifest(manifestPath) {
    if (!existsSync(manifestPath)) return null;
    const raw = await readFile(manifestPath, 'utf8');
    return JSON.parse(raw);
}

/**
 * @param {Record<string, any>} config
 * @param {ReturnType<typeof parseArgs>} args
 */
function applyCliOverrides(config, args) {
    const out = { ...config };
    if (Array.isArray(args.input) && args.input.length > 0) out.input = args.input;
    if (args.output) out.output = args.output;
    if (args.maxWorkers && Number.isFinite(args.maxWorkers)) out.parallelism = args.maxWorkers;
    return out;
}

/**
 * @param {any[]} items
 * @param {number} limit
 * @param {(item: any) => Promise<any>} worker
 */
async function runWithConcurrency(items, limit, worker) {
    const concurrency = Math.max(1, Number(limit || 4));
    const results = [];
    let cursor = 0;

    async function consume() {
        while (cursor < items.length) {
            const index = cursor;
            cursor += 1;
            results[index] = await worker(items[index]);
        }
    }

    const runners = Array.from({ length: concurrency }, () => consume());
    await Promise.all(runners);
    return results;
}

/**
 * @param {import('./lib/contracts.mjs').ProcessedAsset} processed
 * @param {Record<string, any>} config
 */
function validateQuality(processed, config) {
    const failures = [];
    for (const variant of processed.variants) {
        if (processed.type === 'image' && variant.metrics) {
            const isHero = variant.profile.includes('3x');
            const threshold = isHero
                ? config.quality.image.thresholds.hero
                : config.quality.image.thresholds.content;
            if (variant.metrics.ssim != null && variant.metrics.ssim < threshold.ssim) {
                failures.push({
                    sourcePath: processed.sourcePath,
                    profile: variant.profile,
                    metric: 'ssim',
                    value: variant.metrics.ssim,
                    threshold: threshold.ssim,
                });
            }
            if (variant.metrics.psnr != null && variant.metrics.psnr < threshold.psnr) {
                failures.push({
                    sourcePath: processed.sourcePath,
                    profile: variant.profile,
                    metric: 'psnr',
                    value: variant.metrics.psnr,
                    threshold: threshold.psnr,
                });
            }
        }
    }
    return failures;
}

async function buildToolchainFingerprint(config) {
    const tools = await detectToolVersions(config);
    return [
        `node:${process.version}`,
        `gltf:${tools.gltfTransform}`,
        `toktx:${tools.toktx}`,
        `basisu:${tools.basisu}`,
        `pyftsubset:${tools.pyftsubset}`,
    ].join('|');
}

async function detectToolVersions(config) {
    const gltfCommand = config.tools.gltf.command.split(' ');
    const gltfVersion = await getToolVersion(gltfCommand[0], [
        ...gltfCommand.slice(1),
        '--version',
    ]);
    const toktxVersion = await getToolVersion(config.tools.texture.toktx, ['--version']);
    const basisuVersion = await getToolVersion(config.tools.texture.basisu, ['-version']);
    const pyftsubsetVersion = await getToolVersion(config.tools.font.pyftsubset, ['--version']);
    return {
        node: process.version,
        gltfTransform: gltfVersion,
        toktx: toktxVersion,
        basisu: basisuVersion,
        pyftsubset: pyftsubsetVersion,
    };
}

async function readGitHead(command, args) {
    const { runCommand } = await import('./workers/utils.mjs');
    const result = await runCommand('git', [command, ...args], { allowFailure: true });
    if (result.code !== 0) return 'unknown';
    return (result.stdout || '').trim() || 'unknown';
}

main().catch((error) => {
    globalThis.console.error('[asset-pipeline] fatal', error);
    process.exitCode = 1;
});
