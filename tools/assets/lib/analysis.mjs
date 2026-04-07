import { readFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { stableStringify } from './manifest.mjs';

/**
 * @param {import('./contracts.mjs').AssetInput[]} assets
 * @param {string[]} textFiles
 * @param {Record<string, any>} config
 * @returns {Promise<import('./contracts.mjs').AuditDoc>}
 */
export async function runAssetAudit(assets, textFiles, config) {
    const duplicates = detectDuplicates(assets);
    const unused = await detectUnusedAssets(assets, textFiles);
    const oversized = detectOversized(assets, config.budgets);

    const alerts = [];
    if (duplicates.length > 0) {
        alerts.push({
            severity: 'warn',
            code: 'DUPLICATE_ASSETS',
            message: `${duplicates.length} duplicate hash groups detected.`,
        });
    }
    if (oversized.length > 0) {
        alerts.push({
            severity: 'error',
            code: 'BUDGET_EXCEEDED',
            message: `${oversized.length} assets exceed device-tier budgets.`,
        });
    }

    return {
        schemaVersion: '1.0.0',
        generatedAt: new Date().toISOString(),
        duplicatesDetected: duplicates.length,
        unusedDetected: unused.length,
        oversizedDetected: oversized.length,
        duplicates,
        unused,
        oversized,
        alerts,
    };
}

/**
 * @param {import('./contracts.mjs').AssetInput[]} assets
 */
function detectDuplicates(assets) {
    const map = new Map();
    for (const asset of assets) {
        const hash = asset.content.toString('hex').slice(0, 32);
        if (!map.has(hash)) map.set(hash, []);
        map.get(hash).push(asset.relativePath);
    }

    return [...map.entries()]
        .filter(([, sources]) => sources.length > 1)
        .map(([hash, sources]) => ({
            hash,
            sources: [...sources].sort((a, b) => a.localeCompare(b)),
        }))
        .sort((a, b) => a.hash.localeCompare(b.hash));
}

/**
 * @param {import('./contracts.mjs').AssetInput[]} assets
 * @param {string[]} textFiles
 */
async function detectUnusedAssets(assets, textFiles) {
    const references = await buildReferenceSet(textFiles);
    const result = [];

    for (const asset of assets) {
        const publicRef = `/${asset.relativePath}`;
        const baseRef = path.basename(asset.relativePath);
        if (!references.has(publicRef) && !references.has(baseRef)) {
            result.push({ path: asset.relativePath, reason: 'not_referenced_in_codebase_corpus' });
        }
    }

    return result.sort((a, b) => a.path.localeCompare(b.path));
}

/**
 * @param {import('./contracts.mjs').AssetInput[]} assets
 * @param {Record<string, any>} budgets
 */
function detectOversized(assets, budgets) {
    const result = [];
    const rules = [
        ['mobile', budgets.mobile],
        ['tablet', budgets.tablet],
        ['desktop', budgets.desktop],
    ];

    for (const asset of assets) {
        for (const [tier, budget] of rules) {
            const cap = resolveBudgetCap(asset.ext, budget);
            if (typeof cap === 'number' && asset.bytes > cap) {
                result.push({ path: asset.relativePath, size: asset.bytes, budget: cap, tier });
                break;
            }
        }
    }

    return result.sort((a, b) => a.path.localeCompare(b.path));
}

/**
 * @param {string} ext
 * @param {Record<string, number>} budget
 */
function resolveBudgetCap(ext, budget) {
    if (['.jpg', '.jpeg', '.png', '.webp', '.avif'].includes(ext)) return budget.imageMax;
    if (['.gltf', '.glb'].includes(ext)) return budget.gltfMax;
    if (['.ktx2', '.basis'].includes(ext)) return budget.textureMax;
    if (['.ttf', '.otf', '.woff', '.woff2'].includes(ext)) return budget.fontMax;
    return null;
}

/**
 * @param {string[]} textFiles
 */
async function buildReferenceSet(textFiles) {
    const references = new Set();
    const pathRegex =
        /\/[A-Za-z0-9_\-/.]+\.(?:png|jpe?g|webp|avif|svg|gif|glb|gltf|ktx2|basis|ttf|otf|woff2?)/gi;
    const fileRegex =
        /[A-Za-z0-9_\-/.]+\.(?:png|jpe?g|webp|avif|svg|gif|glb|gltf|ktx2|basis|ttf|otf|woff2?)/gi;

    for (const filePath of textFiles) {
        let content = '';
        try {
            content = await readFile(filePath, 'utf8');
        } catch {
            continue;
        }

        for (const match of content.matchAll(pathRegex)) {
            references.add(match[0]);
            references.add(path.basename(match[0]));
        }
        for (const match of content.matchAll(fileRegex)) {
            references.add(match[0]);
            references.add(path.basename(match[0]));
        }
    }

    return references;
}

/**
 * @param {string} outputPath
 * @param {import('./contracts.mjs').AuditDoc} doc
 */
export async function writeAudit(outputPath, doc) {
    await mkdir(path.dirname(outputPath), { recursive: true });
    await writeFile(outputPath, stableStringify(doc), 'utf8');
}
