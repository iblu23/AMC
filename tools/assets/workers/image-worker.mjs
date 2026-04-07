import sharp from 'sharp';
import { hashContent } from '../lib/cas.mjs';
import { emitVariant } from './utils.mjs';

/**
 * @param {string[]} extensions
 * @returns {import('../lib/contracts.mjs').AssetWorker}
 */
export function createImageWorker(extensions) {
    const extSet = new Set(extensions.map((ext) => ext.toLowerCase()));

    return {
        type: 'image',
        canProcess(asset) {
            return extSet.has(asset.ext);
        },
        async process(asset, ctx) {
            const sourceHash = hashContent(asset.content, {
                algorithm: ctx.hashAlgorithm,
                salt: `source:image:${ctx.configHash}`,
            });

            let image;
            let sourceMeta;
            try {
                image = sharp(asset.content, { failOn: 'none' }).rotate();
                sourceMeta = await image.metadata();
            } catch {
                ctx.logger.warn(
                    'Unsupported image buffer encountered; emitting passthrough variant.',
                    {
                        source: asset.relativePath,
                    }
                );
                const passthrough = await emitVariant(
                    asset.content,
                    'image',
                    'passthrough',
                    asset.ext,
                    ctx
                );
                return {
                    type: 'image',
                    sourceHash,
                    sourcePath: asset.relativePath,
                    sourceSize: asset.bytes,
                    variants: [
                        {
                            profile: 'passthrough',
                            format: asset.ext.replace('.', ''),
                            outputPath: passthrough.outputPath,
                            outputHash: passthrough.outputHash,
                            optimizedSize: passthrough.optimizedSize,
                            qualityIndicators: {
                                passthrough: true,
                            },
                            metrics: {
                                ssim: null,
                                psnr: null,
                            },
                        },
                    ],
                    meta: {
                        width: null,
                        height: null,
                        colorSpace: null,
                        hasAlpha: null,
                        metadataPolicy: 'passthrough',
                        iccPolicy: 'passthrough',
                    },
                };
            }
            const widths = ctx.config.profiles.imageWidths;
            const scales = ctx.config.profiles.imageScales;
            const variants = [];

            for (let index = 0; index < widths.length; index += 1) {
                const width = widths[index];
                const scale = scales[index] ?? `${index + 1}x`;
                const base = image
                    .resize({ width, withoutEnlargement: true })
                    .withMetadata(ctx.config.colorPolicy.preserveIcc ? {} : { icc: undefined });

                const avifBuffer = await base
                    .clone()
                    .avif({
                        quality: ctx.config.quality.image.avif,
                        effort: ctx.config.quality.image.effort,
                    })
                    .toBuffer();
                const webpBuffer = await base
                    .clone()
                    .webp({ quality: ctx.config.quality.image.webp, effort: 6 })
                    .toBuffer();

                const avifOut = await emitVariant(
                    avifBuffer,
                    'image',
                    `image-${scale}-avif`,
                    '.avif',
                    ctx
                );
                const webpOut = await emitVariant(
                    webpBuffer,
                    'image',
                    `image-${scale}-webp`,
                    '.webp',
                    ctx
                );

                const avifMetrics = await compareImageQuality(asset.content, avifBuffer);
                const webpMetrics = await compareImageQuality(asset.content, webpBuffer);

                variants.push({
                    profile: `responsive-${scale}`,
                    format: 'avif',
                    outputPath: avifOut.outputPath,
                    outputHash: avifOut.outputHash,
                    optimizedSize: avifOut.optimizedSize,
                    qualityIndicators: {
                        quality: ctx.config.quality.image.avif,
                        effort: ctx.config.quality.image.effort,
                        hasAlpha: Boolean(sourceMeta.hasAlpha),
                        colorSpace: sourceMeta.space ?? 'unknown',
                        iccPreserved: Boolean(ctx.config.colorPolicy.preserveIcc),
                    },
                    metrics: avifMetrics,
                });
                variants.push({
                    profile: `responsive-${scale}-fallback`,
                    format: 'webp',
                    outputPath: webpOut.outputPath,
                    outputHash: webpOut.outputHash,
                    optimizedSize: webpOut.optimizedSize,
                    qualityIndicators: {
                        quality: ctx.config.quality.image.webp,
                        effort: 6,
                        hasAlpha: Boolean(sourceMeta.hasAlpha),
                        colorSpace: sourceMeta.space ?? 'unknown',
                        iccPreserved: Boolean(ctx.config.colorPolicy.preserveIcc),
                    },
                    metrics: webpMetrics,
                });
            }

            const blurBuffer = await image
                .clone()
                .resize({ width: 20 })
                .avif({ quality: 25, effort: 4 })
                .toBuffer();
            const blurOut = await emitVariant(blurBuffer, 'image', 'blur', '.avif', ctx);
            variants.push({
                profile: 'blur',
                format: 'avif',
                outputPath: blurOut.outputPath,
                outputHash: blurOut.outputHash,
                optimizedSize: blurOut.optimizedSize,
                qualityIndicators: {
                    placeholder: true,
                    base64: blurBuffer.toString('base64'),
                },
                metrics: {
                    ssim: null,
                    psnr: null,
                },
            });

            return {
                type: 'image',
                sourceHash,
                sourcePath: asset.relativePath,
                sourceSize: asset.bytes,
                variants,
                meta: {
                    width: sourceMeta.width ?? null,
                    height: sourceMeta.height ?? null,
                    colorSpace: sourceMeta.space ?? null,
                    hasAlpha: Boolean(sourceMeta.hasAlpha),
                    metadataPolicy: ctx.config.metadataPolicy.strip ? 'strip' : 'keep',
                    iccPolicy: ctx.config.colorPolicy.preserveIcc ? 'preserve' : 'strip',
                },
            };
        },
    };
}

/**
 * @param {Buffer} source
 * @param {Buffer} target
 */
async function compareImageQuality(source, target) {
    const src = sharp(source).ensureAlpha();
    const metadata = await src.metadata();
    const width = metadata.width ?? 1;
    const height = metadata.height ?? 1;

    const srcRaw = await src.raw().toBuffer();
    const tgtRaw = await sharp(target)
        .resize({ width, height, fit: 'fill' })
        .ensureAlpha()
        .raw()
        .toBuffer();

    let mse = 0;
    let meanSrc = 0;
    let meanTgt = 0;

    for (let i = 0; i < srcRaw.length; i += 1) {
        const diff = srcRaw[i] - tgtRaw[i];
        mse += diff * diff;
        meanSrc += srcRaw[i];
        meanTgt += tgtRaw[i];
    }
    mse /= srcRaw.length;
    meanSrc /= srcRaw.length;
    meanTgt /= tgtRaw.length;

    let varSrc = 0;
    let varTgt = 0;
    let cov = 0;
    for (let i = 0; i < srcRaw.length; i += 1) {
        const ds = srcRaw[i] - meanSrc;
        const dt = tgtRaw[i] - meanTgt;
        varSrc += ds * ds;
        varTgt += dt * dt;
        cov += ds * dt;
    }
    varSrc /= srcRaw.length;
    varTgt /= srcRaw.length;
    cov /= srcRaw.length;

    const c1 = (0.01 * 255) ** 2;
    const c2 = (0.03 * 255) ** 2;
    const ssim =
        ((2 * meanSrc * meanTgt + c1) * (2 * cov + c2)) /
        ((meanSrc ** 2 + meanTgt ** 2 + c1) * (varSrc + varTgt + c2));
    const psnr = mse === 0 ? 99 : 10 * Math.log10((255 * 255) / mse);

    return {
        ssim: Number(ssim.toFixed(5)),
        psnr: Number(psnr.toFixed(3)),
    };
}
