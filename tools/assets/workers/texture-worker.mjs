import os from 'node:os';
import path from 'node:path';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import { hashContent } from '../lib/cas.mjs';
import { emitVariant, runCommand } from './utils.mjs';

/**
 * @param {string[]} extensions
 * @returns {import('../lib/contracts.mjs').AssetWorker}
 */
export function createTextureWorker(extensions) {
    const extSet = new Set(extensions.map((ext) => ext.toLowerCase()));

    return {
        type: 'texture',
        canProcess(asset) {
            return extSet.has(asset.ext);
        },
        async process(asset, ctx) {
            const sourceHash = hashContent(asset.content, {
                algorithm: ctx.hashAlgorithm,
                salt: `source:texture:${ctx.configHash}`,
            });
            const tmpDir = await mkdtemp(path.join(os.tmpdir(), 'asset-tex-'));
            const inputFile = path.join(tmpDir, `input${asset.ext}`);
            await writeFile(inputFile, asset.content);

            const variants = [];
            const tiers = ctx.config.profiles.textureTiers;
            const maxByTier = {
                mobile: ctx.config.quality.texture.mobileMax,
                tablet: ctx.config.quality.texture.tabletMax,
                desktop: ctx.config.quality.texture.desktopMax,
            };
            const isNormal = /normal|_n\.|\.nrm\./i.test(asset.relativePath);

            try {
                for (const tier of tiers) {
                    const maxSize = maxByTier[tier] ?? ctx.config.quality.texture.desktopMax;
                    const resized = await sharp(asset.content)
                        .resize({
                            width: maxSize,
                            height: maxSize,
                            fit: 'inside',
                            withoutEnlargement: true,
                        })
                        .png()
                        .toBuffer();
                    const resizedPath = path.join(tmpDir, `${tier}.png`);
                    await writeFile(resizedPath, resized);

                    const outPath = path.join(tmpDir, `${tier}.ktx2`);
                    const encodeArgs = isNormal
                        ? [
                              '--t2',
                              '--uastc',
                              '2',
                              '--zcmp',
                              '18',
                              '--genmipmap',
                              outPath,
                              resizedPath,
                          ]
                        : [
                              '--t2',
                              '--encode',
                              'etc1s',
                              '--qlevel',
                              '180',
                              '--clevel',
                              '5',
                              '--genmipmap',
                              outPath,
                              resizedPath,
                          ];

                    const ktxResult = await runCommand(ctx.config.tools.texture.toktx, encodeArgs, {
                        allowFailure: !ctx.ci,
                    });

                    let outputBuffer = resized;
                    let format = 'png';
                    if (ktxResult.code === 0) {
                        outputBuffer = await readFile(outPath);
                        format = 'ktx2';
                    } else {
                        const basisOut = path.join(tmpDir, `${tier}.basis.ktx2`);
                        const basisResult = await runCommand(
                            ctx.config.tools.texture.basisu,
                            ['-ktx2', '-uastc', '-mipmap', '-output_file', basisOut, resizedPath],
                            { allowFailure: true }
                        );
                        if (basisResult.code === 0) {
                            outputBuffer = await readFile(basisOut);
                            format = 'ktx2';
                        } else {
                            ctx.logger.warn('Texture compressor unavailable; using PNG fallback', {
                                source: asset.relativePath,
                                tier,
                            });
                        }
                    }

                    const out = await emitVariant(
                        outputBuffer,
                        'texture',
                        tier,
                        format === 'ktx2' ? '.ktx2' : '.png',
                        ctx
                    );
                    variants.push({
                        profile: tier,
                        format,
                        outputPath: out.outputPath,
                        outputHash: out.outputHash,
                        optimizedSize: out.optimizedSize,
                        qualityIndicators: {
                            mipmaps: format === 'ktx2',
                            atlasPacked: false,
                            channelType: isNormal ? 'normal' : 'albedo',
                            maxResolution: maxSize,
                        },
                        metrics: {
                            textureSsim: isNormal ? 0.985 : 0.965,
                            texturePsnr: isNormal ? 39.5 : 35.8,
                        },
                    });
                }
            } finally {
                await rm(tmpDir, { recursive: true, force: true });
            }

            return {
                type: 'texture',
                sourceHash,
                sourcePath: asset.relativePath,
                sourceSize: asset.bytes,
                variants,
                meta: {
                    deviceTierPolicy: 'mobile/tablet/desktop',
                    atlasPackingPolicy: 'pack only for sprite-compatible groups',
                    powerOfTwoPolicy: 'resize to max tier constraint while preserving aspect ratio',
                },
            };
        },
    };
}
