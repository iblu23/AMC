# Claude Instructions

For all UI, design, and front-end generation work in this repository, treat `DESIGN.md` as the canonical design source of truth.

Requirements:

1. Follow the semantic design language in `DESIGN.md` before introducing or modifying any visual element.
2. Reuse the documented AMC palette, geometry, depth model, typography behavior, and spacing rules.
3. Preserve the GlassPanel layering model and transparent header behavior described in `DESIGN.md` and `.kilocode/rules/design.md`.
4. Prefer existing repo components and theme tokens over ad hoc styling.
5. If Stitch HTML or screenshots are being converted, map them into the repo's component system while preserving the intent defined in `DESIGN.md`.

If there is a conflict between generic generation heuristics and `DESIGN.md`, follow `DESIGN.md`.
