import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { hashText } from './cas.mjs';

/**
 * @param {string} filePath
 */
export async function loadConfig(filePath) {
    const raw = await readFile(filePath, 'utf8');
    if (filePath.endsWith('.json')) {
        return JSON.parse(raw);
    }
    if (filePath.endsWith('.yaml') || filePath.endsWith('.yml')) {
        const { parse } = await importYamlParser();
        return parse(raw);
    }

    throw new Error(`Unsupported config format for ${filePath}. Use .json, .yaml, or .yml`);
}

/**
 * @param {Record<string, any>} config
 * @param {string} cwd
 */
export function resolveConfigPaths(config, cwd) {
    const input = Array.isArray(config.input) ? config.input : [config.input ?? 'public'];

    return {
        schemaVersion: config.schemaVersion ?? '1.0.0',
        input,
        output: path.resolve(cwd, config.output ?? 'public/_optimized'),
        cacheDir: path.resolve(cwd, config.cacheDir ?? '.asset-cas'),
        manifests: {
            assets: path.resolve(cwd, config.manifests?.assets ?? 'manifests/assets-manifest.json'),
            deleteList: path.resolve(
                cwd,
                config.manifests?.deleteList ?? 'manifests/delete-list.json'
            ),
            audit: path.resolve(cwd, config.manifests?.audit ?? 'manifests/asset-audit.json'),
            provenanceDir: path.resolve(
                cwd,
                config.manifests?.provenanceDir ?? 'manifests/provenance'
            ),
        },
        include: config.include ?? ['**/*'],
        exclude: config.exclude ?? ['**/*.map', '**/.DS_Store'],
        parallelism: Number(config.parallelism ?? 4),
        hashAlgorithm: config.hashAlgorithm ?? 'sha256',
        logLevel: config.logLevel ?? 'info',
        jsonLogs: Boolean(config.jsonLogs),
        metadataPolicy: {
            strip: config.metadataPolicy?.strip ?? true,
            keepCopyright: config.metadataPolicy?.keepCopyright ?? false,
        },
        colorPolicy: {
            targetColorSpace: config.colorPolicy?.targetColorSpace ?? 'srgb',
            preserveIcc: config.colorPolicy?.preserveIcc ?? true,
        },
        quality: {
            image: {
                avif: Number(config.quality?.image?.avif ?? 48),
                webp: Number(config.quality?.image?.webp ?? 74),
                effort: Number(config.quality?.image?.effort ?? 6),
                thresholds: {
                    hero: {
                        ssim: Number(config.quality?.image?.thresholds?.hero?.ssim ?? 0.985),
                        psnr: Number(config.quality?.image?.thresholds?.hero?.psnr ?? 40),
                    },
                    content: {
                        ssim: Number(config.quality?.image?.thresholds?.content?.ssim ?? 0.975),
                        psnr: Number(config.quality?.image?.thresholds?.content?.psnr ?? 36),
                    },
                },
            },
            gltf: {
                draco: Boolean(config.quality?.gltf?.draco ?? true),
                simplifyRatio: Number(config.quality?.gltf?.simplifyRatio ?? 0.6),
                maxRmsError: Number(config.quality?.gltf?.maxRmsError ?? 0.002),
                maxError: Number(config.quality?.gltf?.maxError ?? 0.008),
            },
            texture: {
                mobileMax: Number(config.quality?.texture?.mobileMax ?? 1024),
                tabletMax: Number(config.quality?.texture?.tabletMax ?? 2048),
                desktopMax: Number(config.quality?.texture?.desktopMax ?? 4096),
                thresholds: {
                    albedoSsim: Number(config.quality?.texture?.thresholds?.albedoSsim ?? 0.96),
                    normalSsim: Number(config.quality?.texture?.thresholds?.normalSsim ?? 0.98),
                },
            },
            font: {
                display: config.quality?.font?.display ?? 'swap',
            },
        },
        profiles: config.profiles ?? {
            imageWidths: [640, 1280, 1920],
            imageScales: ['1x', '2x', '3x'],
            textureTiers: ['mobile', 'tablet', 'desktop'],
            gltfLods: [1.0, 0.6, 0.35],
        },
        budgets: {
            mobile: {
                imageMax: Number(config.budgets?.mobile?.imageMax ?? 350 * 1024),
                gltfMax: Number(config.budgets?.mobile?.gltfMax ?? 1.2 * 1024 * 1024),
                textureMax: Number(config.budgets?.mobile?.textureMax ?? 1.0 * 1024 * 1024),
                fontMax: Number(config.budgets?.mobile?.fontMax ?? 120 * 1024),
            },
            tablet: {
                imageMax: Number(config.budgets?.tablet?.imageMax ?? 550 * 1024),
                gltfMax: Number(config.budgets?.tablet?.gltfMax ?? 2.0 * 1024 * 1024),
                textureMax: Number(config.budgets?.tablet?.textureMax ?? 1.8 * 1024 * 1024),
                fontMax: Number(config.budgets?.tablet?.fontMax ?? 160 * 1024),
            },
            desktop: {
                imageMax: Number(config.budgets?.desktop?.imageMax ?? 900 * 1024),
                gltfMax: Number(config.budgets?.desktop?.gltfMax ?? 3.0 * 1024 * 1024),
                textureMax: Number(config.budgets?.desktop?.textureMax ?? 2.8 * 1024 * 1024),
                fontMax: Number(config.budgets?.desktop?.fontMax ?? 220 * 1024),
            },
        },
        tools: {
            image: {
                useSquoosh: Boolean(config.tools?.image?.useSquoosh ?? false),
            },
            gltf: {
                command: config.tools?.gltf?.command ?? 'npx @gltf-transform/cli',
            },
            texture: {
                toktx: config.tools?.texture?.toktx ?? 'toktx',
                basisu: config.tools?.texture?.basisu ?? 'basisu',
            },
            font: {
                pyftsubset: config.tools?.font?.pyftsubset ?? 'pyftsubset',
            },
        },
        workers: {
            imageExtensions: config.workers?.imageExtensions ?? [
                '.png',
                '.jpg',
                '.jpeg',
                '.webp',
                '.avif',
            ],
            gltfExtensions: config.workers?.gltfExtensions ?? ['.gltf', '.glb'],
            textureExtensions: config.workers?.textureExtensions ?? [
                '.ktx2',
                '.basis',
                '.png',
                '.jpg',
                '.jpeg',
                '.webp',
            ],
            fontExtensions: config.workers?.fontExtensions ?? ['.ttf', '.otf', '.woff', '.woff2'],
        },
    };
}

/**
 * @param {Record<string, any>} config
 * @returns {string}
 */
export function buildConfigHash(config) {
    return hashText(JSON.stringify(config));
}

/**
 * @returns {Promise<{ parse: (raw: string) => any }>}
 */
async function importYamlParser() {
    try {
        const yaml = await import('yaml');
        return { parse: yaml.parse };
    } catch (error) {
        throw new Error(
            'YAML config requested but dependency "yaml" is not installed. Install it or use JSON config.'
        );
    }
}
