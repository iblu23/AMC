import os from 'node:os';
import path from 'node:path';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { hashContent } from '../lib/cas.mjs';
import { emitVariant, runCommand } from './utils.mjs';

/**
 * @param {string[]} extensions
 * @returns {import('../lib/contracts.mjs').AssetWorker}
 */
export function createFontWorker(extensions) {
    const extSet = new Set(extensions.map((ext) => ext.toLowerCase()));

    return {
        type: 'font',
        canProcess(asset) {
            return extSet.has(asset.ext);
        },
        async process(asset, ctx) {
            const sourceHash = hashContent(asset.content, {
                algorithm: ctx.hashAlgorithm,
                salt: `source:font:${ctx.configHash}`,
            });

            const tmpDir = await mkdtemp(path.join(os.tmpdir(), 'asset-font-'));
            const inputFile = path.join(tmpDir, `input${asset.ext}`);
            const latinOut = path.join(tmpDir, 'latin.woff2');
            const latinExtOut = path.join(tmpDir, 'latin-ext.woff2');
            await mkdir(tmpDir, { recursive: true });
            await writeFile(inputFile, asset.content);

            const variants = [];
            const pyftsubset = ctx.config.tools.font.pyftsubset;

            try {
                const latinArgs = [
                    inputFile,
                    `--output-file=${latinOut}`,
                    '--flavor=woff2',
                    '--layout-features=*',
                    '--unicodes=U+0000-00FF',
                ];
                const latinExtArgs = [
                    inputFile,
                    `--output-file=${latinExtOut}`,
                    '--flavor=woff2',
                    '--layout-features=*',
                    '--unicodes=U+0100-024F',
                ];

                const latinResult = await runCommand(pyftsubset, latinArgs, {
                    allowFailure: !ctx.ci,
                });
                const latinExtResult = await runCommand(pyftsubset, latinExtArgs, {
                    allowFailure: !ctx.ci,
                });

                if (latinResult.code !== 0 || latinExtResult.code !== 0) {
                    ctx.logger.warn(
                        'pyftsubset unavailable or failed; using passthrough font asset',
                        {
                            source: asset.relativePath,
                        }
                    );
                    const passthrough = await emitVariant(
                        asset.content,
                        'font',
                        'full',
                        asset.ext,
                        ctx
                    );
                    variants.push({
                        profile: 'full',
                        format: asset.ext.replace('.', ''),
                        outputPath: passthrough.outputPath,
                        outputHash: passthrough.outputHash,
                        optimizedSize: passthrough.optimizedSize,
                        qualityIndicators: {
                            mode: 'passthrough',
                            fontDisplay: ctx.config.quality.font.display,
                        },
                    });
                } else {
                    const latinBuffer = await readFile(latinOut);
                    const latinExtBuffer = await readFile(latinExtOut);
                    const latinVariant = await emitVariant(
                        latinBuffer,
                        'font',
                        'latin',
                        '.woff2',
                        ctx
                    );
                    const latinExtVariant = await emitVariant(
                        latinExtBuffer,
                        'font',
                        'latin-ext',
                        '.woff2',
                        ctx
                    );
                    variants.push({
                        profile: 'latin',
                        format: 'woff2',
                        outputPath: latinVariant.outputPath,
                        outputHash: latinVariant.outputHash,
                        optimizedSize: latinVariant.optimizedSize,
                        qualityIndicators: {
                            subset: 'latin',
                            fontDisplay: ctx.config.quality.font.display,
                            preloadCritical: true,
                        },
                    });
                    variants.push({
                        profile: 'latin-ext',
                        format: 'woff2',
                        outputPath: latinExtVariant.outputPath,
                        outputHash: latinExtVariant.outputHash,
                        optimizedSize: latinExtVariant.optimizedSize,
                        qualityIndicators: {
                            subset: 'latin-ext',
                            fontDisplay: ctx.config.quality.font.display,
                            preloadCritical: false,
                        },
                    });
                }
            } finally {
                await rm(tmpDir, { recursive: true, force: true });
            }

            return {
                type: 'font',
                sourceHash,
                sourcePath: asset.relativePath,
                sourceSize: asset.bytes,
                variants,
                meta: {
                    fallbackStack:
                        'ui-sans-serif, -apple-system, BlinkMacSystemFont, Segoe UI, Helvetica Neue, Arial, sans-serif',
                    variableFontRecommended: asset.relativePath.toLowerCase().includes('var'),
                },
            };
        },
    };
}
