# AMC Design Source Of Truth

This document is the canonical design reference for AI-generated UI work in this repository.

It translates AMC's technical theme tokens, Stitch project metadata, and glassmorphism implementation into a semantic design language that should be reused consistently across new screens, components, and refinements.

Primary reference inputs:

- Repo design rules: `.kilocode/rules/design.md`
- Theme tokens: `src/data/themePresets.ts`
- Glass implementation: `src/components/shared/GlassPanel.tsx`
- Stitch project: `AMC Hero Enhancement` (`projects/776638469121742049`)
- Stitch design system: `[2026-03-26] Hero Enhancement Luxury System`

## Canonical Token Registry

This section is the single source of truth for AMC visual tokens.

- `DESIGN.md` owns the canonical token values.
- `AMC_LangChain.py`, `polish/brand_consistency.py`, skills, and instruction files must derive token authority from this registry instead of redefining competing token tables.
- `src/components/FuturisticHeroPanel.tsx` and `src/components/IntroGlassPanel.tsx` remain implementation references that should be kept in sync with this registry.
- Legacy names `FuturisticHeroHeader` and `IntroPagePanel` map to those implementation references only; they are not an alternate source of truth.

<!-- AMC_TOKEN_REGISTRY_START -->

```json
{
    "AMC_BRAND_COLOURS": {
        "brand-plum-deep": "#775262",
        "brand-plum-dark": "#5B3B4A",
        "brand-plum-darker": "#3F212E",
        "brand-plum-light": "#977C89",
        "brand-plum-soft": "#AE919D",
        "brand-plum-mid-dark": "#866877",
        "surface-warm-1": "#FFFDFA",
        "surface-warm-2": "#FCF8F2",
        "surface-warm-3": "#FAF5EE",
        "brand-champagne": "#CEA378",
        "brand-champagne-dark": "#B8845A",
        "brand-champagne-light": "#C9935A",
        "text-primary": "#2E192B",
        "text-secondary": "rgba(46,25,43,0.82)",
        "text-muted": "rgba(46,25,43,0.55)",
        "text-description": "rgba(46,25,43,0.96)",
        "text-headline-line2": "rgba(46,25,43,0.52)",
        "text-wordmark": "rgba(46,25,43,0.82)",
        "text-cta-primary": "rgba(46,25,43,0.80)",
        "text-cta-secondary": "rgba(46,25,43,0.55)",
        "glass-white-10": "rgba(255,255,255,0.1)",
        "glass-white-20": "rgba(255,255,255,0.2)",
        "glass-white-42": "rgba(255,255,255,0.42)",
        "glass-white-48": "rgba(255,255,255,0.48)",
        "glass-white-92": "rgba(255,255,255,0.92)",
        "border-glass": "rgba(206,163,120,0.18)",
        "border-glass-strong": "rgba(206,163,120,0.38)",
        "border-cta-secondary": "rgba(93,58,93,0.28)",
        "decorative-dot": "rgba(119,82,98,0.42)",
        "panel-bg-start": "rgba(255,253,250,0.76)",
        "panel-bg-mid": "rgba(252,248,242,0.72)",
        "panel-bg-end": "rgba(250,245,238,0.68)",
        "panel-bg-fallback-start": "rgba(255,253,250,0.94)",
        "panel-bg-fallback-mid": "rgba(252,248,242,0.92)",
        "panel-bg-fallback-end": "rgba(250,245,238,0.90)",
        "logo-bg": "rgba(255,255,255,0.82)",
        "logo-border": "rgba(206,163,120,0.22)",
        "cta-primary-bg": "rgba(255,252,248,0.88)",
        "cta-primary-border-hover": "rgba(93,58,93,0.32)",
        "cta-secondary-bg-hover": "rgba(93,58,93,0.05)",
        "cta-secondary-border-hover": "rgba(93,58,93,0.45)",
        "panel-shadow": "0 1px 0 rgba(255,255,255,0.92) inset, 0 8px 32px rgba(0,0,0,0.05)",
        "logo-shadow": "0 2px 12px rgba(46,25,43,0.06), 0 1px 0 rgba(255,255,255,0.9) inset"
    },
    "HERO_TYPOGRAPHY": {
        "headline": {
            "font-family": "var(--font-heading, serif)",
            "font-weight": "normal",
            "sizes": {
                "default": "text-5xl",
                "sm": "text-6xl",
                "md": "text-7xl",
                "lg": "text-8xl"
            },
            "line-height": "1.24",
            "letter-spacing": "tight",
            "color": "rgb(119, 82, 98)"
        },
        "headline-line2": {
            "font-family": "var(--font-heading, serif)",
            "font-weight": "light",
            "sizes": {
                "default": "text-4xl",
                "sm": "text-5xl",
                "md": "text-6xl"
            },
            "letter-spacing": "wide",
            "color": "rgba(46,25,43,0.52)"
        },
        "wordmark": {
            "font-family": "var(--font-body, sans-serif)",
            "font-weight": "medium",
            "size": "text-xs",
            "letter-spacing": "0.22em",
            "text-transform": "uppercase",
            "color": "rgba(46,25,43,0.82)"
        },
        "description": {
            "font-family": "var(--font-body, sans-serif)",
            "font-weight": "medium",
            "sizes": {
                "default": "text-base",
                "sm": "text-lg",
                "md": "text-xl"
            },
            "line-height": "relaxed",
            "letter-spacing": "wide",
            "color": "rgba(46,25,43,0.96)"
        },
        "cta": {
            "font-family": "var(--font-body, sans-serif)",
            "font-weight": "medium",
            "size": "text-sm",
            "letter-spacing": "0.14em",
            "text-transform": "uppercase"
        }
    },
    "GRADIENT_DEFINITIONS": {
        "decorative-line": "linear-gradient(90deg, transparent 0%, rgba(174,145,157,0.5) 12%, rgba(174,145,159,0.5) 24%, rgba(151,124,137,0.5) 36%, rgba(143,116,129,0.5) 48%, rgba(134,104,119,0.5) 60%, rgba(119,82,98,0.5) 72%, rgba(91,59,74,0.5) 84%, rgba(63,33,46,0.5) 92%, transparent 100%)",
        "border-stroke": "linear-gradient(148deg, rgba(91,59,74,0.75) 0%, rgba(119,82,98,0.75) 18%, rgba(151,124,137,0.75) 38%, rgba(174,145,157,0.75) 50%, rgba(151,124,137,0.75) 62%, rgba(134,104,119,0.75) 82%, rgba(63,33,46,0.75) 100%)",
        "panel-background": "linear-gradient(160deg, rgba(255,253,250,0.76) 0%, rgba(252,248,242,0.72) 45%, rgba(250,245,238,0.68) 100%)",
        "panel-background-fallback": "linear-gradient(160deg, rgba(255,253,250,0.94) 0%, rgba(252,248,242,0.92) 45%, rgba(250,245,238,0.90) 100%)",
        "glass-shimmer": "linear-gradient(120deg, transparent 20%, rgba(206,163,120,0.4) 36%, rgba(255,253,250,0.6) 42%, rgba(206,163,120,0.4) 48%, transparent 64%)",
        "hero-background-top": "radial-gradient(ellipse at top right, rgba(243,232,255,0.40) 0%, transparent 70%)",
        "hero-background-bottom": "radial-gradient(ellipse at bottom left, rgba(255,248,235,0.50) 0%, transparent 70%)",
        "hero-vignette": "linear-gradient(to bottom, rgba(255,255,255,0.42) 0%, transparent 50%, rgba(255,255,255,0.48) 100%)",
        "hero-mask": "linear-gradient(to bottom, black 85%, transparent 100%)",
        "page-intro-mask": "linear-gradient(to bottom, black 70%, transparent 100%)"
    },
    "ANIMATION_TOKENS": {
        "hero-ease": [0.22, 0.61, 0.36, 1],
        "glass-shimmer-duration": "6s ease-in-out infinite",
        "glass-shimmer-bg-size": "200% 100%",
        "glass-shimmer-opacity": "0.035",
        "panel-mount": "700ms cubic-bezier(.22,.61,.36,1)",
        "reveal-stagger": "0.08",
        "reveal-stagger-tablet": "0.1",
        "reveal-duration-scale-tablet": "0.8"
    },
    "LAYOUT_TOKENS": {
        "panel-border-radius": "2rem",
        "panel-border": "1px solid rgba(206,163,120,0.18)",
        "panel-padding-x": {
            "default": "px-6",
            "sm": "sm:px-10"
        },
        "panel-padding-y": {
            "default": "py-12",
            "sm": "sm:py-16",
            "md": "md:py-20"
        },
        "logo-size": {
            "default": "w-16 h-16",
            "sm": "sm:w-20 sm:h-20"
        },
        "logo-border-radius": "rounded-2xl",
        "cta-padding": "px-9 py-3.5",
        "cta-border-radius": "rounded-full",
        "decorative-line-width": "w-8",
        "decorative-line-width-diamond": "w-10",
        "diamond-size": "w-1 h-1",
        "diamond-rotation": "rotate-45",
        "page-intro-height": "70vh",
        "hero-mask-height": "100%",
        "panel-backdrop-filter": "blur(24px) saturate(1.45) brightness(1.01)",
        "section-backdrop-filter": "blur(32px) saturate(1.6) brightness(1.02)"
    },
    "REFERENCE_COMPONENTS": [
        "src/components/FuturisticHeroPanel.tsx",
        "src/components/IntroGlassPanel.tsx"
    ],
    "RUNTIME_COMPONENT_ALIASES": {
        "FuturisticHeroHeader": "src/components/FuturisticHeroPanel.tsx",
        "IntroPagePanel": "src/components/IntroGlassPanel.tsx"
    }
}
```

<!-- AMC_TOKEN_REGISTRY_END -->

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
2. Treat the Canonical Token Registry in this file as the authoritative machine-readable token library
3. Use `src/components/FuturisticHeroPanel.tsx` and `src/components/IntroGlassPanel.tsx` as implementation references, not as competing token authorities
4. Map legacy names `FuturisticHeroHeader` and `IntroPagePanel` through the registry aliases in this file
5. Prefer semantic descriptors first, token names second, raw hex last
6. Use existing AMC token mappings where available
7. Keep terminology stable across prompts, generated outputs, and validator rules
8. Default to premium medical restraint over visual experimentation

## 11. Stitch Conversion Notes

When converting Stitch output into repo code:

- download both HTML and screenshots for accurate reference
- map Stitch HTML to the repo's actual component library rather than copying structure blindly
- preserve semantic intent even if implementation primitives differ
- use repo components and theme tokens as the final source of implementation truth

If a new Stitch project supersedes `AMC Hero Enhancement`, update this file rather than allowing multiple conflicting design descriptions to accumulate.

## 12. Procedures Designer Modal Reference

The Procedures Manager runtime designer modal must follow these implementation references:

- Component: `src/components/admin/ProcedureDesignerModal.tsx`
- Token file: `src/components/admin/procedureDesignerTokens.ts`

Required behavior and visual constraints:

- Preserve 8px rhythm in panel spacing and field grouping
- Use layered warm-glass shell with high-contrast text and visible focus indicators
- Keep transition timing in the `duration-200 ease-in-out` family for inputs and controls
- Maintain keyboard-first behavior: focus trap, Escape close, and deterministic heading focus on open
- Keep preview panel typography calm and editorial (no dense dashboard treatment)
