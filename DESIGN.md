# AMC Design Source Of Truth

This document is the canonical design reference for AI-generated UI work in this repository.

It translates AMC's technical theme tokens, Stitch project metadata, and glassmorphism implementation into a semantic design language that should be reused consistently across new screens, components, and refinements.

Primary reference inputs:

- Repo design rules: `.kilocode/rules/design.md`
- Theme tokens: `src/data/themePresets.ts`
- Glass implementation: `src/components/shared/GlassPanel.tsx`
- Stitch project: `AMC Hero Enhancement` (`projects/776638469121742049`)
- Stitch design system: `[2026-03-26] Hero Enhancement Luxury System`

## 1. Visual Theme

Creative direction: **Luminous Clinical Luxury**

This interface should feel like a private aesthetic clinic that prefers restraint over spectacle.
It is airy, polished, and quietly expensive rather than flashy.
The experience should read as:

- **Airy**: generous negative space, open composition, light-filled surfaces
- **Refined**: subtle transitions, soft glass layers, almost invisible ornamentation
- **Clinical but warm**: never cold, never harsh, never aggressive
- **Editorial**: strong hierarchy, calm pacing, measured emphasis
- **Trustworthy**: premium medical clarity, not startup novelty

Avoid generic SaaS styling, dense dashboards, loud gradients, heavy shadows, and over-animated surfaces.

## 2. Color Palette

Use evocative color names consistently. Do not reduce the palette to generic words like "gold" or "purple" when documenting or prompting AI.

| Semantic Name        | Token                  | Hex       | Functional Role                                                                |
| -------------------- | ---------------------- | --------- | ------------------------------------------------------------------------------ |
| Champagne Veil       | `--beige-richest-hex`  | `#cea378` | Signature accent, premium highlights, elevated call-to-action emphasis         |
| Cashmere Mist        | `--beige-cashmere-hex` | `#e4dde2` | Main light background wash, soft section surfaces, calm canvas color           |
| Iris Haze            | `--beige-iris-hex`     | `#eae4ec` | Secondary background layer, subtle contrast zones, gentle tonal separation     |
| Soft Plum Ink        | `--dark-plum`          | `#2e192b` | Primary text, premium contrast, grounding dark elements                        |
| Violet Glass Edge    | `--glass-violet`       | `#8b5cf6` | Transparent glass border accent, plum-violet edge lighting, refined separation |
| Ivory Light          | `UNMAPPED`             | `#ffffff` | Highlight source, glass gradient apex, luminous white overlay                  |
| Warm Porcelain       | `UNMAPPED`             | `#f5ede4` | Stitch neutral override, editorial hero wash, premium beige substrate          |
| Near-Black Precision | `UNMAPPED`             | `#0d0d0d` | High-contrast headline and hero emphasis in Stitch-generated hero work         |

### Color Behavior

- Backgrounds should feel layered, not flat.
- Contrast should come from tonal shifts and material depth, not loud chroma jumps.
- Accent color is for authority and select emphasis, not saturation-heavy decoration.
- Violet is primarily a glass-edge and luminescence color, not a dominant fill.
- Black or near-black headline text may be used in hero contexts when the Stitch source requires maximum editorial contrast.

### Functional Mapping

- **Primary actions**: Champagne Veil, Soft Plum Ink text, or dark text on luminous surfaces depending on context
- **Base text**: Soft Plum Ink
- **Supporting surfaces**: Cashmere Mist and Iris Haze
- **Glass borders and light refraction**: Violet Glass Edge at low opacity
- **Hero atmosphere**: Ivory Light to Warm Porcelain vertical gradients

## 3. Geometry And Shape

The system favors soft architecture over sharp geometry.

- **Primary buttons**: pill-shaped or near-pill, fully rounded, calm rather than playful
- **Panels and cards**: generously rounded, "soft architectural corners" rather than tight app-card radii
- **Glass containers**: rounded enough to feel sculpted, never boxy
- **Small controls**: rounded but still disciplined; avoid toy-like bubbles

Use these descriptions in prompts and reviews:

- "Pill-shaped" for CTAs and key chips
- "Subtly sculpted corners" for content cards
- "Soft gallery-frame rounding" for premium panels

Do not introduce sharp-cornered utility UI unless a strict data-table context truly requires it.

## 4. Depth And Elevation

Depth must feel atmospheric, not stacked like consumer cards.

Preferred depth language:

- **Whisper-soft diffused shadows**
- **Ambient lift**
- **Frosted layering**
- **Glass edge glow**
- **Editorial depth without heaviness**

### Rules

- Avoid heavy black shadows.
- Prefer blur, transparency, tonal layering, and faint inner highlights.
- Borders should often be translucent rather than opaque.
- Section separation should come from material and tone shifts, not obvious divider lines.

### AMC GlassPanel Model

All six glass layers must remain conceptually intact:

1. Ambient glow behind the panel
2. Violet-gold luminescence halo
3. Purple glass border frame
4. Main frosted glass body
5. Inner glass gradient
6. Radial highlight bloom

If a generated design collapses these into a single flat translucent rectangle, it is off-system.

## 5. Typography

Primary font direction from both repo and Stitch source: **Inter-driven editorial sans**.

Typography should feel:

- clean
- poised
- deliberate
- medically credible
- high-end but not ornamental

### Typographic Behavior

- Headlines should be crisp, composed, and slightly condensed in feeling through controlled spacing
- Body text should remain calm and readable with generous spacing
- Navigation and supporting labels can use wider tracking for luxury pacing
- Headline contrast is allowed to be stronger than body contrast in hero contexts

### Practical Guidance

- Headings: semibold, editorial, dark plum or near-black
- Body: regular, calm, softly contrasted
- Labels and nav: controlled uppercase or wide-tracked labeling where appropriate
- Avoid decorative serif insertion unless explicitly grounded in a new approved design system

## 6. Layout And Spacing

Spacing should signal luxury through restraint.

Layout language:

- **Generous breathing room**
- **Editorial spacing rhythm**
- **Wide gutters**
- **Measured vertical cadence**
- **Minimal but intentional alignment**

### Composition Rules

- Prefer open layouts over dense blocks
- Use vertical stacking with consistent spacing logic
- Let one strong focal area dominate each screen section
- Keep section transitions soft and tonal
- Avoid crowded control clusters

### Grid Behavior

- Desktop layouts should feel wide and composed, not cramped into narrow containers
- Content blocks should align cleanly but not feel mechanically repetitive
- Hero sections may use asymmetrical balance if the composition remains calm and premium

## 7. Components

### Buttons

Buttons should feel like refined objects, not default UI controls.

- Pill-shaped silhouette
- Soft glass or lightly bordered body
- Dark text or high-legibility text treatment
- No aggressive glossy effects
- Hover states should increase refinement, not drama

Use terms like:

- "soft glass CTA"
- "champagne-accent primary action"
- "plum-edged secondary pill"

### Cards And Panels

- Cards should feel like gallery plaques behind frosted glass
- No hard divider lines inside cards unless unavoidable
- Use tonal layering for hierarchy
- Premium cards should read as calm containers, not widgets

### Headers

- Transparent by default
- Little to no visible chrome
- Scroll state should remain restrained and nearly invisible
- Navigation should feel light, premium, and non-blocking

### Forms

- Inputs should feel soft, minimal, and medically trustworthy
- Focus states should use subtle glow or refined contrast shifts
- Avoid thick borders and overfilled fields

## 8. Motion

Motion is supportive, not performative.

- Use slow, soft, editorial reveal patterns
- Favor fade, lift, and subtle parallax over elastic motion
- Hover transitions should suggest polish, not novelty
- Reduced motion support is mandatory; remove motion rather than merely slowing it

## 9. Do And Do Not

### Do

- Use consistent evocative naming for colors and surfaces
- Explain the functional role of each visual choice when documenting it
- Reuse the same terminology in prompts, docs, and reviews
- Map generated UI back to existing AMC tokens whenever possible
- Preserve the GlassPanel depth model and transparent header logic

### Do Not

- Say only "use blue" or "use purple"
- Invent unrelated visual directions
- Introduce generic dashboard cards, thick borders, or template-level shadows
- Flatten glass panels into plain translucent boxes
- Add loud saturation or novelty gradients that overpower the calm palette

## 10. AI Implementation Rules

When generating or editing UI, Claude Code and other agents should:

1. Treat this file as the design source of truth
2. Prefer semantic descriptors first, token names second, raw hex last
3. Use existing AMC token mappings where available
4. Keep terminology stable across prompts and generated outputs
5. Default to premium medical restraint over visual experimentation

## 11. Stitch Conversion Notes

When converting Stitch output into repo code:

- download both HTML and screenshots for accurate reference
- map Stitch HTML to the repo's actual component library rather than copying structure blindly
- preserve semantic intent even if implementation primitives differ
- use repo components and theme tokens as the final source of implementation truth

If a new Stitch project supersedes `AMC Hero Enhancement`, update this file rather than allowing multiple conflicting design descriptions to accumulate.
