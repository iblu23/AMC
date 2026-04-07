import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

/**
 * Stable JSON stringify: recursively sorts object keys.
 * @param {unknown} value
 * @returns {string}
 */
export function stableStringify(value) {
    return JSON.stringify(sortKeys(value), null, 2) + '\n';
}

/**
 * @param {unknown} value
 * @returns {unknown}
 */
function sortKeys(value) {
    if (Array.isArray(value)) return value.map(sortKeys);
    if (value && typeof value === 'object') {
        const input = /** @type {Record<string, unknown>} */ (value);
        const out = {};
        for (const key of Object.keys(input).sort()) {
            out[key] = sortKeys(input[key]);
        }
        return out;
    }
    return value;
}

/**
 * @param {import('./contracts.mjs').ManifestEntry[]} entries
 * @param {string|null} [buildId]
 * @returns {import('./contracts.mjs').ManifestDoc}
 */
export function buildManifest(payload) {
    const assets = [...payload.assets].sort((a, b) => a.sourcePath.localeCompare(b.sourcePath));
    const originalBytes = assets.reduce((acc, asset) => acc + asset.originalSize, 0);
    const optimizedBytes = assets.reduce(
        (acc, asset) =>
            acc +
            asset.variants.reduce((variantAcc, variant) => variantAcc + variant.optimizedSize, 0),
        0
    );
    const savingsPct =
        originalBytes > 0
            ? Number((((originalBytes - optimizedBytes) / originalBytes) * 100).toFixed(2))
            : 0;

    return {
        schemaVersion: '1.0.0',
        generatedAt: payload.generatedAt,
        pipeline: {
            runId: payload.runId,
            configHash: payload.configHash,
            toolchainFingerprint: payload.toolchainFingerprint,
            dryRun: payload.dryRun,
        },
        summary: {
            assetsScanned: payload.assetsScanned,
            assetsOptimized: assets.length,
            duplicatesDetected: payload.duplicatesDetected,
            unusedDetected: payload.unusedDetected,
            oversizedDetected: payload.oversizedDetected,
            originalBytes,
            optimizedBytes,
            savingsPct,
        },
        assets,
    };
}

/**
 * @param {string} manifestPath
 * @param {import('./contracts.mjs').ManifestDoc} manifest
 */
export async function emitManifest(manifestPath, manifest) {
    await mkdir(path.dirname(manifestPath), { recursive: true });
    await writeFile(manifestPath, stableStringify(manifest), 'utf8');
}
