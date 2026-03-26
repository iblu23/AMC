# Internal Design Boundary

This area isolates design-only workflows from the production application code.

Subfolders:

- `figma-data/` for exported Figma data, manifests, and raw design payloads.
- `generated-ui/` for generated components, markup, and intermediate UI output.
- `tokens/` for simplified design tokens derived from Figma snapshots.
- `components/` for simplified component definitions derived from Figma snapshots.
- `tooling/` for scripts, prompts, and utilities used by the design workflow.

Guidelines:

- Keep experimental or generated assets here until they are reviewed.
- Store Figma credentials in environment configuration only, never in files under `internal/design/`.
- Do not import directly from this area into `src/` without an explicit integration step.
- Prefer the simplified `tokens/` and `components/` outputs when giving design context to an LLM.
- Treat this as a staging boundary, not a runtime source of truth.

Plugin workflow:

- `npm run design:sync` exports the latest enriched manifest to `internal/design/figma-data/figma-ui.json` for a local Figma plugin workflow.
- `npm run design:sync:serve` serves the latest export at `http://127.0.0.1:3333/figma-data`.
- The plugin scaffold lives in `figma-plugin/` and consumes the same token-aware JSON contract.
