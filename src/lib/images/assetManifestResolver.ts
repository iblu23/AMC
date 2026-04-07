export interface AssetVariant {
    profile: string;
    format: string;
    outputPath: string;
    outputHash: string;
    optimizedSize: number;
    qualityIndicators?: Record<string, string | number | boolean | null>;
    metrics?: Record<string, number | null>;
}

export interface ManifestAssetEntry {
    id: string;
    type: 'image' | 'gltf' | 'texture' | 'font';
    sourcePath: string;
    sourceHash: string;
    originalSize: number;
    variants: AssetVariant[];
    provenanceRef: string;
}

export interface AssetManifest {
    schemaVersion: string;
    generatedAt: string;
    assets: ManifestAssetEntry[];
}

export interface ResolveManifestImageOptions {
    profile?: string;
    fallbackProfiles?: string[];
}

function normalizeSourcePath(sourcePath: string): string {
    return sourcePath.replace(/^\//, '').replace(/^public\//, '');
}

function normalizeOutputPath(outputPath: string): string {
    const value = outputPath.replace(/^public\//, '');
    return value.startsWith('/') ? value : `/${value}`;
}

export function resolveImageFromManifest(
    manifest: AssetManifest | null | undefined,
    sourcePath: string,
    options: ResolveManifestImageOptions = {}
): string | null {
    if (!manifest || !Array.isArray(manifest.assets)) {
        return null;
    }

    const normalizedSource = normalizeSourcePath(sourcePath);
    const imageEntry = manifest.assets.find(
        (entry) =>
            entry.type === 'image' && normalizeSourcePath(entry.sourcePath) === normalizedSource
    );

    if (!imageEntry || imageEntry.variants.length === 0) {
        return null;
    }

    const targetProfile = options.profile ?? 'responsive-2x';
    const fallbackProfiles = options.fallbackProfiles ?? [
        'responsive-1x',
        'responsive-2x',
        'responsive-3x',
        'responsive-1x-fallback',
        'responsive-2x-fallback',
        'responsive-3x-fallback',
    ];

    const preferred = imageEntry.variants.find((variant) => variant.profile === targetProfile);
    if (preferred) {
        return normalizeOutputPath(preferred.outputPath);
    }

    for (const fallback of fallbackProfiles) {
        const variant = imageEntry.variants.find((entry) => entry.profile === fallback);
        if (variant) {
            return normalizeOutputPath(variant.outputPath);
        }
    }

    return normalizeOutputPath(imageEntry.variants[0].outputPath);
}

export async function loadAssetManifest(manifestPath = '/manifests/assets-manifest.json') {
    if (typeof window === 'undefined') {
        return null;
    }

    try {
        const response = await fetch(manifestPath, { method: 'GET', cache: 'force-cache' });
        if (!response.ok) {
            return null;
        }
        const manifest = (await response.json()) as AssetManifest;
        return manifest;
    } catch {
        return null;
    }
}
