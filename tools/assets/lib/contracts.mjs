/**
 * @typedef {'debug'|'info'|'warn'|'error'} LogLevel
 *
 * @typedef {'image'|'gltf'|'texture'|'font'} AssetType
 *
 * @typedef {'mobile'|'tablet'|'desktop'} DeviceTier
 *
 * @typedef {Object} AssetInput
 * @property {string} sourcePath Absolute source path.
 * @property {string} relativePath Path relative to configured input roots.
 * @property {string} ext Lower-case extension with leading dot.
 * @property {Buffer} content Raw asset bytes.
 * @property {number} bytes Source byte size.
 *
 * @typedef {Object} AssetQualityMetrics
 * @property {number|null} [ssim]
 * @property {number|null} [psnr]
 * @property {number|null} [dracoRmsError]
 * @property {number|null} [dracoMaxError]
 * @property {number|null} [textureSsim]
 * @property {number|null} [texturePsnr]
 *
 * @typedef {Object} AssetVariant
 * @property {string} profile
 * @property {string} format
 * @property {string} outputPath
 * @property {string} outputHash
 * @property {number} optimizedSize
 * @property {Object<string, string|number|boolean|null>} [qualityIndicators]
 * @property {AssetQualityMetrics} [metrics]
 * @property {Object<string, string|number|boolean|null>} [meta]
 *
 * @typedef {Object} AssetProvenance
 * @property {string} provenanceVersion
 * @property {string} sourceHash
 * @property {string} sourcePath
 * @property {number} sourceSize
 * @property {string} assetType
 * @property {string} configHash
 * @property {string} toolchainFingerprint
 * @property {string} runId
 * @property {string} gitCommit
 * @property {string} gitBranch
 * @property {string} createdAt
 * @property {Record<string, string>} tools
 * @property {AssetVariant[]} variants
 *
 * @typedef {Object} ProcessedAsset
 * @property {AssetType} type
 * @property {string} sourceHash
 * @property {string} sourcePath
 * @property {number} sourceSize
 * @property {AssetVariant[]} variants
 * @property {Object<string, string|number|boolean|null>} [meta]
 *
 * @typedef {Object} DeleteCandidate
 * @property {string} path
 * @property {string} reason
 * @property {string} warning
 * @property {number} safeAfterDays
 *
 * @typedef {Object} DeleteListDoc
 * @property {string} schemaVersion
 * @property {string} generatedAt
 * @property {DeleteCandidate[]} deleteCandidates
 * @property {Array<{from: string, to: string, strategy: string}>} rewriteHints
 *
 * @typedef {Object} AuditDoc
 * @property {string} schemaVersion
 * @property {string} generatedAt
 * @property {number} duplicatesDetected
 * @property {number} unusedDetected
 * @property {number} oversizedDetected
 * @property {Array<{hash: string, sources: string[]}>} duplicates
 * @property {Array<{path: string, reason: string}>} unused
 * @property {Array<{path: string, size: number, budget: number, tier: DeviceTier}>} oversized
 * @property {Array<{severity: 'warn'|'error', code: string, message: string}>} alerts
 *
 * @typedef {Object} ManifestAssetEntry
 * @property {string} id
 * @property {AssetType} type
 * @property {string} sourcePath
 * @property {string} sourceHash
 * @property {number} originalSize
 * @property {AssetVariant[]} variants
 * @property {string} provenanceRef
 * @property {Object<string, string|number|boolean|null>} [sourceMeta]
 *
 * @typedef {Object} ManifestDoc
 * @property {string} schemaVersion
 * @property {string} generatedAt
 * @property {{ runId: string, configHash: string, toolchainFingerprint: string, dryRun: boolean }} pipeline
 * @property {{ assetsScanned: number, assetsOptimized: number, duplicatesDetected: number, unusedDetected: number, oversizedDetected: number, originalBytes: number, optimizedBytes: number, savingsPct: number }} summary
 * @property {ManifestAssetEntry[]} assets
 *
 * @typedef {Object} WorkerContext
 * @property {import('./logger.mjs').Logger} logger
 * @property {Record<string, any>} config
 * @property {string} outDir
 * @property {string} hashAlgorithm
 * @property {boolean} dryRun
 * @property {boolean} force
 * @property {boolean} ci
 * @property {string} toolchainFingerprint
 * @property {string} configHash
 * @property {string} runId
 *
 * @typedef {Object} AssetWorker
 * @property {AssetType} type
 * @property {(asset: AssetInput) => boolean} canProcess
 * @property {(asset: AssetInput, ctx: WorkerContext) => Promise<ProcessedAsset>} process
 */

export {};
