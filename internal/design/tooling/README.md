# Figma Tooling

This folder contains design-only tooling for pulling Figma data into the isolated internal design boundary.

Setup

1. Generate a Figma personal access token in your Figma account.
2. Store it in environment configuration, not in code:
    - local development: `.env.local`
    - CI or hosting: secret manager or deployment environment variables
3. Register your primary Figma files with `FIGMA_FILE_KEYS`.

Environment variables

- `FIGMA_API_TOKEN` for the token used by the sync script.
- `FIGMA_FILE_KEYS` for the Figma file list.
  Format: `Marketing Site=abc123,Admin Shell=def456`
- `FIGMA_API_BASE_URL` only if you need a non-default Figma API host.

Commands

- `npm run design:figma:sync:dry` validates configuration and shows the planned sync.
- `npm run design:figma:sync` pulls the latest file payloads from Figma and writes them into `internal/design/figma-data/`.
- `npm run design:figma:transform:dry` inspects synced snapshots and shows the simplified outputs it will generate.
- `npm run design:figma:transform` converts raw Figma snapshots into simplified tokens and component definitions.
- `npm run design:figma:refresh` runs sync and then transformation in sequence.

Rules

- Treat synced Figma data as read-only input.
- Treat generated token and component files as derived artifacts that should be refreshed through tooling, not hand-maintained.
- Do not put active tokens in tracked files.
- If a token was ever committed, rotate it in Figma and move it to a secret store.
