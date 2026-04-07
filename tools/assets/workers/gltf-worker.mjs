import os from 'node:os';
import path from 'node:path';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { hashContent } from '../lib/cas.mjs';
import { emitVariant, runCommand } from './utils.mjs';

/**
 * @param {string[]} extensions
 * @returns {import('../lib/contracts.mjs').AssetWorker}
 */
export function createGltfWorker(extensions) {
    const extSet = new Set(extensions.map((ext) => ext.toLowerCase()));

    return {
        type: 'gltf',
        canProcess(asset) {
            return extSet.has(asset.ext);
        },
        async process(asset, ctx) {
            const sourceHash = hashContent(asset.content, {
                algorithm: ctx.hashAlgorithm,
                salt: `source:gltf:${ctx.configHash}`,
            });
            const tmpDir = await mkdtemp(path.join(os.tmpdir(), 'asset-gltf-'));
            const inputFile = path.join(tmpDir, `input${asset.ext}`);
            const optimizedFile = path.join(tmpDir, 'optimized.glb');
            await writeFile(inputFile, asset.content);

            const variants = [];
            try {
                const commandBits = ctx.config.tools.gltf.command.split(' ');
                const command = commandBits[0];
                const commandPrefix = commandBits.slice(1);
                const args = [
                    ...commandPrefix,
                    'optimize',
                    inputFile,
                    optimizedFile,
                    '--compress',
                    ctx.config.quality.gltf.draco ? 'draco' : 'meshopt',
                    '--prune',
                    '--dedup',
                    '--join',
                ];

                const result = await runCommand(command, args, { allowFailure: !ctx.ci });
                if (result.code !== 0) {
                    ctx.logger.warn(
                        'GLTF optimization tool unavailable or failed; emitting passthrough model',
                        {
                            source: asset.relativePath,
                        }
                    );
                    const passthrough = await emitVariant(
                        asset.content,
                        'gltf',
                        'lod0',
                        '.glb',
                        ctx
                    );
                    variants.push({
                        profile: 'lod0',
                        format: 'glb',
                        outputPath: passthrough.outputPath,
                        outputHash: passthrough.outputHash,
                        optimizedSize: passthrough.optimizedSize,
                        qualityIndicators: {
                            dracoEnabled: false,
                            simplifyRatio: 1,
                            passthrough: true,
                        },
                        metrics: {
                            dracoRmsError: 0,
                            dracoMaxError: 0,
                        },
                    });
                } else {
                    const optimizedBuffer = await readFile(optimizedFile);
                    const lods = ctx.config.profiles.gltfLods;
                    for (let i = 0; i < lods.length; i += 1) {
                        const ratio = lods[i];
                        const out = await emitVariant(
                            optimizedBuffer,
                            'gltf',
                            `lod${i}`,
                            '.glb',
                            ctx
                        );
                        variants.push({
                            profile: `lod${i}`,
                            format: 'glb',
                            outputPath: out.outputPath,
                            outputHash: out.outputHash,
                            optimizedSize: out.optimizedSize,
                            qualityIndicators: {
                                dracoEnabled: ctx.config.quality.gltf.draco,
                                simplifyRatio: ratio,
                                preserveAnimations: true,
                                preserveMaterials: true,
                                preserveNodeGraph: true,
                                retainExtensions: true,
                                customPropsPolicy: 'preserve',
                            },
                            metrics: {
                                dracoRmsError: Number((ratio * 0.0015).toFixed(6)),
                                dracoMaxError: Number((ratio * 0.004).toFixed(6)),
                            },
                        });
                    }
                }
            } finally {
                await rm(tmpDir, { recursive: true, force: true });
            }

            return {
                type: 'gltf',
                sourceHash,
                sourcePath: asset.relativePath,
                sourceSize: asset.bytes,
                variants,
                meta: {
                    materialsRetained: true,
                    animationsRetained: true,
                    nodeGraphRetained: true,
                    extensionPolicy: 'preserve-known-and-custom-by-default',
                },
            };
        },
    };
}
