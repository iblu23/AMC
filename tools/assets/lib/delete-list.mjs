import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { stableStringify } from './manifest.mjs';

/**
 * @param {import('./contracts.mjs').ManifestDoc|null} previous
 * @param {import('./contracts.mjs').ManifestDoc} next
 * @returns {import('./contracts.mjs').DeleteListDoc}
 */
export function buildDeleteList(previous, next) {
    if (!previous) {
        return {
            schemaVersion: '1.0.0',
            generatedAt: next.generatedAt,
            deleteCandidates: [],
            rewriteHints: [],
        };
    }

    const nextOutputs = new Set();
    for (const asset of next.assets) {
        for (const variant of asset.variants) {
            nextOutputs.add(variant.outputPath);
        }
    }

    const deleteCandidates = [];
    const rewriteHints = [];
    for (const oldAsset of previous.assets) {
        const nextAsset = next.assets.find((asset) => asset.sourcePath === oldAsset.sourcePath);
        for (const oldVariant of oldAsset.variants) {
            if (!nextOutputs.has(oldVariant.outputPath)) {
                deleteCandidates.push({
                    path: oldVariant.outputPath,
                    reason: 'orphaned_variant',
                    warning: 'No longer present in current asset manifest output.',
                    safeAfterDays: 14,
                });
            }
        }

        if (nextAsset && nextAsset.variants.length > 0 && oldAsset.variants.length > 0) {
            rewriteHints.push({
                from: oldAsset.sourcePath,
                to: nextAsset.variants[0].outputPath,
                strategy: 'manifest-resolver',
            });
        }
    }

    return {
        schemaVersion: '1.0.0',
        generatedAt: next.generatedAt,
        deleteCandidates: deleteCandidates.sort((a, b) => a.path.localeCompare(b.path)),
        rewriteHints,
    };
}

/**
 * @param {string} outputPath
 * @param {import('./contracts.mjs').DeleteListDoc} doc
 */
export async function writeDeleteList(outputPath, doc) {
    await mkdir(path.dirname(outputPath), { recursive: true });
    await writeFile(outputPath, stableStringify(doc), 'utf8');
}
