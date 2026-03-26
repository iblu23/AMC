# Design Tokens

Simplified design tokens extracted from Figma snapshots by `npm run design:figma:transform`.

## Files

After running the transform, this folder contains:

| File              | Format   | Purpose                                            |
| ----------------- | -------- | -------------------------------------------------- |
| `colors.json`     | JSON     | Color tokens: name, hex, rgba, opacity             |
| `colors.md`       | Markdown | Human/LLM-readable color reference table           |
| `typography.json` | JSON     | Typography tokens: font, weight, size, line-height |
| `typography.md`   | Markdown | Human/LLM-readable typography reference table      |
| `spacing.json`    | JSON     | Spacing tokens: unique spacing values from layouts |
| `spacing.md`      | Markdown | Human/LLM-readable spacing reference table         |
| `effects.json`    | JSON     | Effect tokens: shadows, blurs, glows               |
| `effects.md`      | Markdown | Human/LLM-readable effect reference table          |

## Rules

- These files are derived artifacts. Refresh them with `npm run design:figma:transform`.
- Do not edit manually.
- Use the `.md` files when giving design context to an LLM prompt.
- Use the `.json` files when building programmatic tooling.
