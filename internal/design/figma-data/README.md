# Figma Data

This folder stores read-only Figma snapshots synced from the Figma API.

Rules

- Never edit synced JSON files manually.
- Use `npm run design:figma:sync` to refresh data.
- Each synced file gets its own subdirectory with:
  - `file.json` for the raw Figma API response
  - `summary.json` for a compact metadata summary
- `index.json` at the folder root tracks the latest sync manifest.
