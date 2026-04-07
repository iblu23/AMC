# Unified Asset Pipeline Migration Guide

## Scope

This guide covers rollout of the deterministic asset pipeline implemented in `tools/assets` for:

- Images (AVIF primary, WebP fallback)
- 3D models (GLTF/GLB with DRACO and LOD handling)
- Textures (KTX2/Basis and tiered resolution)
- Fonts (subsetting and WOFF2 output)

## Required Tool Versions

Recommended pinned baseline:

- Node: 20.19.x
- sharp: 0.34.5
- @squoosh/cli: 0.7.3
- @gltf-transform/cli: 4.2.1
- yaml: 2.8.1
- toktx: 4.3.x (system binary)
- basisu: 1.16.x (system binary)
- pyftsubset: fonttools 4.59.x (system binary)

## Project Structure

- `tools/assets/cli.mjs` command surface and orchestration
- `tools/assets/default.config.json` default policy
- `tools/assets/lib/` config, manifests, audit, delete-list, utilities
- `tools/assets/workers/` per-type optimization workers
- `manifests/assets-manifest.json` full output mapping
- `manifests/delete-list.json` stale file candidates
- `manifests/asset-audit.json` duplicates/unused/oversized/alerts
- `manifests/provenance/*.json` per-source provenance records

## Step-by-Step Migration

1. Run audit-only first:
    - `npm run assets:audit`
2. Run dry-run optimization to evaluate outputs without writes:
    - `npm run assets:dry-run`
3. Review:
    - `manifests/asset-audit.json`
    - quality failure logs in CLI output
4. Execute full optimization:
    - `npm run assets:optimize`
5. Validate and enforce in CI:
    - `npm run assets:ci`
6. Add periodic cleanup automation using `manifests/delete-list.json`.

## Next/Image Integration Example

Use manifest-driven resolution to map source path to optimized variants.

Helper now available at `src/lib/images/assetManifestResolver.ts`.

```tsx
import Image from 'next/image';
import manifest from '@/manifests/assets-manifest.json';
import { resolveImageFromManifest } from '@/lib/images/assetManifestResolver';

function resolveImage(sourcePath: string, profile = 'responsive-2x') {
    return resolveImageFromManifest(manifest, sourcePath, { profile });
}

export function ClinicHeroImage() {
    const resolved = resolveImage('/images/hero/clinic.jpg', 'responsive-2x');
    if (!resolved) return null;

    return (
        <Image
            src={resolved}
            alt="Clinic interior"
            width={1280}
            height={720}
            priority
            sizes="(max-width: 768px) 100vw, 50vw"
        />
    );
}
```

## GLTF Command Examples

Reference commands used by the pipeline policy:

```bash
npx @gltf-transform/cli inspect public/models/scene.glb
npx @gltf-transform/cli optimize public/models/scene.glb public/_optimized/models/scene.opt.glb --compress draco --prune --dedup --join
npx @gltf-transform/cli simplify public/models/scene.glb public/_optimized/models/scene.lod1.glb --ratio 0.6
npx @gltf-transform/cli simplify public/models/scene.glb public/_optimized/models/scene.lod2.glb --ratio 0.35
```

## Image Color and Metadata Policy

- Preserve visual consistency by targeting sRGB output.
- ICC policy default is preserve; disable only for specific size wins.
- Metadata policy default strips EXIF/IPTC/XMP unless legal retention is required.
- Transparent assets remain transparent in AVIF and WebP.

## Texture Device Tier Policy

- Mobile max edge: 1024
- Tablet max edge: 2048
- Desktop max edge: 4096
- Normal maps: prefer UASTC
- Color/albedo maps: prefer ETC1S
- Always generate mipmaps for KTX2 outputs.

## Font Policy

- Primary approach: subset to latin and latin-ext with `pyftsubset`.
- Output format: WOFF2.
- Recommended CSS: `font-display: swap`.
- Preload only critical route-level fonts.

## Example Manifest Entry

```json
{
    "id": "sha256:abcd...",
    "type": "image",
    "sourcePath": "images/hero/clinic.jpg",
    "sourceHash": "sha256:abcd...",
    "originalSize": 3840291,
    "variants": [
        {
            "profile": "responsive-2x",
            "format": "avif",
            "outputPath": "public/_optimized/image/ab/ab...avif",
            "outputHash": "sha256:1234...",
            "optimizedSize": 318200,
            "qualityIndicators": {
                "quality": 48,
                "savingsPct": 91.71
            },
            "metrics": {
                "ssim": 0.988,
                "psnr": 41.2
            }
        }
    ],
    "provenanceRef": "manifests/provenance/abcd....json"
}
```

## Delete List Format

```json
{
    "schemaVersion": "1.0.0",
    "generatedAt": "2026-04-07T00:00:00.000Z",
    "deleteCandidates": [
        {
            "path": "public/_optimized/image/old/legacy.avif",
            "reason": "orphaned_variant",
            "warning": "No longer present in current asset manifest output.",
            "safeAfterDays": 14
        }
    ],
    "rewriteHints": [
        {
            "from": "images/hero/clinic.jpg",
            "to": "public/_optimized/image/ab/ab...avif",
            "strategy": "manifest-resolver"
        }
    ]
}
```

## CI/CD Integration

Recommended sequence:

1. `npm ci`
2. `npm run assets:audit`
3. `npm run assets:dry-run`
4. `npm run assets:ci`
5. `npm run build`

Gate failures:

- quality metric regression
- oversized asset alerts
- pipeline runtime failures in strict CI mode

## Rollback

1. Select prior manifest from build artifacts.
2. Restore corresponding outputs and provenance snapshots.
3. Repoint deployment to previous optimized set.
4. Re-run smoke checks for image/model/font loading.

## Extension Template for New Asset Types

Add a worker implementing:

- `type`
- `canProcess(asset)`
- `process(asset, ctx)`

Then register in `tools/assets/cli.mjs` and extend config under `workers` and `quality`.
