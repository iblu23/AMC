# Component Definitions

Simplified component structure extracted from Figma snapshots by `npm run design:figma:transform`.

## Files

After running the transform, this folder contains:

| File              | Format   | Purpose                                                            |
| ----------------- | -------- | ------------------------------------------------------------------ |
| `components.json` | JSON     | Full component definitions: layout, variants, properties, children |
| `components.md`   | Markdown | Human/LLM-readable component reference                             |

## Rules

- These files are derived artifacts. Refresh them with `npm run design:figma:transform`.
- Do not edit manually.
- Use `components.md` when giving component context to an LLM prompt.
- Use `components.json` when building automated component generation.
