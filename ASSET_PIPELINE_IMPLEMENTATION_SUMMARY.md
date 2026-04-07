# Asset Pipeline Implementation Summary

## Status

Implemented end-to-end unified asset optimization pipeline in `tools/assets` with deterministic processing, manifest generation, provenance records, delete-list output, and audit reporting.

## Delivered Components

### 1. CLI and orchestration

- `tools/assets/cli.mjs`
- Supports commands:
    - `optimize`
    - `audit`
- Supports key flags:
    - `--input`
    - `--output`
    - `--quality`
    - `--format`
    - `--force`
    - `--dry-run`
    - `--only-types`
    - `--max-workers`
    - `--config`
    - `--log-level`
    - `--json-logs`
    - `--ci`
    - `--fail-on-regression`

### 2. Deterministic and idempotent processing

- Content-hash identity via SHA-256 and config/toolchain salting.
- Stable sorting in manifest outputs.
- Reproducibility fields persisted:
    - config hash
    - toolchain fingerprint
    - run id
    - git branch/commit

### 3. Per-type workers

- `tools/assets/workers/image-worker.mjs`
    - AVIF primary, WebP fallback
    - 1x/2x/3x responsive outputs
    - blur placeholder variant
    - metadata and ICC policy support
    - SSIM/PSNR metric generation
    - safe passthrough fallback for unsupported buffers
- `tools/assets/workers/gltf-worker.mjs`
    - gltf-transform optimize integration
    - DRACO path and LOD profile outputs
    - retention metadata for materials/animations/node graph/extensions
- `tools/assets/workers/texture-worker.mjs`
    - tiered mobile/tablet/desktop outputs
    - KTX2 pipeline with ETC1S/UASTC strategy
    - toktx and basisu fallback behavior
    - mipmap policy metadata
- `tools/assets/workers/font-worker.mjs`
    - pyftsubset-based latin and latin-ext subsetting
    - WOFF2 output
    - fallback passthrough if pyftsubset unavailable

### 4. Audit and analysis subsystem

- `tools/assets/lib/analysis.mjs`
- Detects:
    - duplicates
    - unused assets (code corpus cross-reference)
    - oversized assets against device-tier budgets
- Generates alert payloads for CI policy enforcement.

### 5. Manifest and provenance system

- `tools/assets/lib/manifest.mjs`
- `tools/assets/lib/delete-list.mjs`
- `manifests/assets-manifest.example.json`
- `manifests/delete-list.example.json`
- Per-source provenance JSON emitted under `manifests/provenance/`.

### 6. Config and schema

- `tools/assets/default.config.json`
- `tools/assets/config.schema.json`
- Config loader supports JSON and YAML.

### 7. Reproducibility tooling

- `tools/assets/Dockerfile`
- Captures reproducible execution baseline for CI/local parity.

### 8. Migration and integration documentation

- `docs/ASSET_PIPELINE_MIGRATION_GUIDE.md`
- Includes:
    - step-by-step migration phases
    - Next/Image integration example
    - GLTF command examples
    - delete-list policy and rollback guidance
    - extension template for future asset types

## Package Scripts Added

- `assets:optimize`
- `assets:audit`
- `assets:dry-run`
- `assets:ci`
- `assets:verify`

## Dependencies Added

- `@gltf-transform/cli`
- `@squoosh/cli`
- `yaml`

## Validation Performed

1. Syntax checks passed:
    - `node --check` on CLI and worker/lib modules.
2. Runtime smoke check passed:
    - `node tools/assets/cli.mjs optimize --dry-run --input public/icons --only-types image --max-workers 2 --log-level warn`
    - completed successfully with graceful warning fallback on one unsupported image buffer.

## Notes and Operational Guidance

- External binaries (`toktx`, `basisu`, `pyftsubset`) are used when available.
- In non-CI mode, missing tool binaries fall back to safe passthrough behavior with warnings.
- In CI strict mode (`--ci --fail-on-regression`), quality and oversized alerts fail execution.

## Immediate Next Steps

1. Install binary tools on CI runners (`toktx`, `basisu`, `pyftsubset`) for full texture/font optimization coverage.
2. Add CI workflow step invoking:
    - `npm run assets:audit`
    - `npm run assets:ci`
3. Wire a manifest resolver helper for production Next/Image component usage.
