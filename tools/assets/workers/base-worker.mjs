import path from 'node:path';
import { mkdir, writeFile } from 'node:fs/promises';
import { hashContent, buildCasKey, resolveOutputPath } from '../lib/cas.mjs';

/**
 * Factory for per-type workers.
 * @param {{
 *   type: string,
 *   extensions: string[],
 *   transform?: (content: Buffer) => Promise<Buffer>|Buffer
 * }} spec
 * @returns {import('../lib/contracts.mjs').AssetWorker}
 */
export function createWorker(spec) {
    const extSet = new Set(spec.extensions.map((ext) => ext.toLowerCase()));

    return {
        type: spec.type,
        canProcess(asset) {
            return extSet.has(asset.ext);
        },
        async process(asset, ctx) {
            const transformed = spec.transform
                ? await spec.transform(asset.content)
                : asset.content;
            const contentHash = hashContent(transformed, {
                algorithm: ctx.hashAlgorithm,
                salt: spec.type,
            });
            const casKey = buildCasKey({ type: spec.type, hash: contentHash, ext: asset.ext });
            const outputPath = resolveOutputPath(ctx.outDir, casKey);
            if (!ctx.dryRun) {
                await mkdir(path.dirname(outputPath), { recursive: true });
                await writeFile(outputPath, transformed);
            }

            return {
                type: spec.type,
                contentHash,
                casKey,
                outputPath,
                bytes: transformed.byteLength,
                meta: { sourcePath: asset.relativePath },
            };
        },
    };
}
