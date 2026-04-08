import {
    loadAssetManifest,
    type AssetManifest,
    type ManifestAssetEntry,
} from '@/lib/images/assetManifestResolver';

export type AssetGroup = 'images' | 'textures' | 'models' | 'fonts';

export interface AssetDashboardRow {
    id: string;
    sourcePath: string;
    group: AssetGroup;
    originalSize: number;
    optimizedSize: number;
    savingsPct: number;
    formats: string[];
    dprVariants: string[];
    isOversized: boolean;
    isDuplicate: boolean;
    isUnused: boolean;
}

export interface AssetDashboardDataset {
    generatedAt: string;
    rows: AssetDashboardRow[];
}

function toGroup(type: ManifestAssetEntry['type']): AssetGroup {
    if (type === 'image') return 'images';
    if (type === 'texture') return 'textures';
    if (type === 'gltf') return 'models';
    return 'fonts';
}

function hasTruthyFlag(entry: ManifestAssetEntry, flagName: string): boolean {
    const looseEntry = entry as ManifestAssetEntry & Record<string, unknown>;
    const direct = looseEntry[flagName];
    if (typeof direct === 'boolean') return direct;

    return entry.variants.some((variant) => {
        const indicators = variant.qualityIndicators;
        const value = indicators?.[flagName];
        return value === true;
    });
}

function inferDpr(profile: string): string | null {
    const match = profile.match(/([1-4]x)/i);
    if (!match) return null;
    return match[1].toLowerCase();
}

function toRow(entry: ManifestAssetEntry, duplicateHashes: Set<string>): AssetDashboardRow {
    const optimizedSize = entry.variants.reduce(
        (sum, variant) => sum + (variant.optimizedSize || 0),
        0
    );
    const originalSize = entry.originalSize || 0;
    const savingsPct = originalSize > 0 ? ((originalSize - optimizedSize) / originalSize) * 100 : 0;

    const formats = Array.from(
        new Set(entry.variants.map((variant) => variant.format.toUpperCase()))
    ).sort((a, b) => a.localeCompare(b));

    const dprVariants = Array.from(
        new Set(
            entry.variants
                .map((variant) => inferDpr(variant.profile))
                .filter((value): value is string => Boolean(value))
        )
    ).sort((a, b) => a.localeCompare(b));

    const isOversized =
        hasTruthyFlag(entry, 'oversized') ||
        hasTruthyFlag(entry, 'isOversized') ||
        originalSize > 2 * 1024 * 1024;

    const isUnused = hasTruthyFlag(entry, 'unused') || hasTruthyFlag(entry, 'isUnused');

    return {
        id: entry.id,
        sourcePath: entry.sourcePath,
        group: toGroup(entry.type),
        originalSize,
        optimizedSize,
        savingsPct,
        formats,
        dprVariants,
        isOversized,
        isDuplicate: duplicateHashes.has(entry.sourceHash),
        isUnused,
    };
}

function findDuplicateHashes(assets: ManifestAssetEntry[]): Set<string> {
    const hashCounts = new Map<string, number>();
    assets.forEach((entry) => {
        hashCounts.set(entry.sourceHash, (hashCounts.get(entry.sourceHash) || 0) + 1);
    });

    return new Set(
        Array.from(hashCounts.entries())
            .filter(([, count]) => count > 1)
            .map(([hash]) => hash)
    );
}

function toDataset(manifest: AssetManifest): AssetDashboardDataset {
    const assets = Array.isArray(manifest.assets) ? manifest.assets : [];
    const duplicateHashes = findDuplicateHashes(assets);

    return {
        generatedAt: manifest.generatedAt,
        rows: assets.map((entry) => toRow(entry, duplicateHashes)),
    };
}

export async function loadAssetDashboardDataset(
    manifestPath = '/manifests/assets-manifest.json'
): Promise<AssetDashboardDataset> {
    const manifest = await loadAssetManifest(manifestPath);

    if (!manifest) {
        return {
            generatedAt: '',
            rows: [],
        };
    }

    return toDataset(manifest);
}
