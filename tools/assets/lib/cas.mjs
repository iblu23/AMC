import { createHash } from 'node:crypto';
import path from 'node:path';

/**
 * Deterministic hash over exact bytes (+ optional salt/version tag).
 * @param {Buffer} content
 * @param {{ algorithm?: string, salt?: string }} [opts]
 */
export function hashContent(content, opts = {}) {
    const algorithm = opts.algorithm ?? 'sha256';
    const salt = opts.salt ?? '';
    const hash = createHash(algorithm);
    hash.update('asset-pipeline-v1\n', 'utf8');
    hash.update(salt, 'utf8');
    hash.update(content);
    return hash.digest('hex');
}

/**
 * @param {string} text
 * @param {string} [algorithm]
 */
export function hashText(text, algorithm = 'sha256') {
    const hash = createHash(algorithm);
    hash.update(text, 'utf8');
    return hash.digest('hex');
}

/**
 * @param {Buffer} source
 * @param {string} configHash
 * @param {string} toolchainFingerprint
 * @param {string} assetType
 * @param {string} variantProfile
 * @param {string} [algorithm]
 */
export function buildDeterministicAssetId(
    source,
    configHash,
    toolchainFingerprint,
    assetType,
    variantProfile,
    algorithm = 'sha256'
) {
    const hash = createHash(algorithm);
    hash.update('asset-id-v1\n', 'utf8');
    hash.update(configHash, 'utf8');
    hash.update('\n', 'utf8');
    hash.update(toolchainFingerprint, 'utf8');
    hash.update('\n', 'utf8');
    hash.update(assetType, 'utf8');
    hash.update('\n', 'utf8');
    hash.update(variantProfile, 'utf8');
    hash.update('\n', 'utf8');
    hash.update(source);
    return hash.digest('hex');
}

/**
 * @param {{ type: string, hash: string, ext: string }} params
 */
export function buildCasKey({ type, hash, ext }) {
    const normalizedExt = ext.toLowerCase();
    return `${type}/${hash.slice(0, 2)}/${hash}${normalizedExt}`;
}

/**
 * @param {string} outDir
 * @param {string} casKey
 */
export function resolveOutputPath(outDir, casKey) {
    return path.join(outDir, casKey);
}
