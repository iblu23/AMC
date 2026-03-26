---
name: ui-figma-pipeline
description: UI-to-Figma pipeline skill for extracting components from code, normalizing Tailwind design tokens to Figma primitives, syncing via MCP Stitch tools, and maintaining versioned design snapshots with full AMC glassmorphism fidelity.
---

# UI-to-Figma Pipeline Skill

Specialized domain skill for the UI-FIGMA agent. Provides implementation details, token mappings, and workflow patterns for bridging the AMC codebase to Figma via MCP Stitch.

---

## Pipeline Tools (npm scripts)

### Extraction Layer

| Script                     | Tool                      | Purpose                                                |
| -------------------------- | ------------------------- | ------------------------------------------------------ |
| `npm run design:extract`   | `extract_ui_from_code`    | Scan TSX files → components, Tailwind classes, tokens  |
| `npm run design:normalize` | `normalize_design_tokens` | Map raw classes to AMC design tokens with Figma names  |
| `npm run design:detect`    | `detect_components`       | Classify components, assign priority, gen descriptions |
| `npm run design:pipeline`  | All three in sequence     | Full extraction → normalization → detection pipeline   |

### Execution Layer

| Script                         | Tool                    | Purpose                                             |
| ------------------------------ | ----------------------- | --------------------------------------------------- |
| `npm run design:figma:create`  | `create_figma_file`     | Create/find Figma project file, manage manifest     |
| `npm run design:figma:nodes`   | `sync_figma_nodes`      | Build Figma node specs from detected components     |
| `npm run design:figma:layout`  | `apply_auto_layout`     | Enrich nodes with Auto Layout from Tailwind classes |
| `npm run design:figma:enhance` | `enhance_visual_design` | Apply glassmorphism enhancements per category       |
| `npm run design:full-pipeline` | All 7 tools in sequence | Full extraction → nodes → layout → enhance pipeline |

### Project MCP Layer

| Script                                    | Tool                         | Purpose                                                |
| ----------------------------------------- | ---------------------------- | ------------------------------------------------------ |
| `npm run design:figma:sync:script`        | `run_figma_sync_script`      | Execute sync-figma.ts (pull from Figma REST API)       |
| `npm run design:figma:transform:pipeline` | `run_figma_transform_script` | Transform Figma snapshots (layout/components/full)     |
| `npm run design:snapshot:raw`             | `save_design_snapshot`       | Save raw-ui versioned snapshot (post-detection)        |
| `npm run design:snapshot:enhanced`        | `save_design_snapshot`       | Save enhanced-ui versioned snapshot (post-enhancement) |

### Tool source files

- `internal/design/tooling/extract-ui-from-code.ts`
- `internal/design/tooling/normalize-design-tokens.ts`
- `internal/design/tooling/detect-components.ts`
- `internal/design/tooling/create-figma-file.ts`
- `internal/design/tooling/sync-figma-nodes.ts`
- `internal/design/tooling/apply-auto-layout.ts`
- `internal/design/tooling/enhance-visual-design.ts`
- `internal/design/tooling/run-figma-sync-script.ts`
- `internal/design/tooling/run-figma-transform-script.ts`
- `internal/design/tooling/save-design-snapshot.ts`

### Tool outputs

- `internal/design/generated-ui/extraction-{timestamp}.json`
- `internal/design/tokens/normalized-{timestamp}.json`
- `internal/design/components/detected-{timestamp}.json`
- `internal/design/figma-data/files-manifest.json`
- `internal/design/figma-data/sync-manifest-{timestamp}.json`
- `internal/design/figma-data/layout-enriched-{timestamp}.json`
- `internal/design/figma-data/enhanced-{timestamp}.json`
- `internal/design/snapshots/{label}-{timestamp}.json`
- `internal/design/tokens/figma-tokens-{timestamp}.json`
- `internal/design/components/figma-components-{timestamp}.json`

---

## Tailwind → Figma Token Mapping

### Colors

| Tailwind / CSS Variable | Figma Token Name   | Hex                      |
| ----------------------- | ------------------ | ------------------------ |
| `--beige-richest-hex`   | `Primary/Gold`     | `#cea277`                |
| `--beige-cashmere-hex`  | `Background/Light` | `#f0e8ef`                |
| `--beige-iris-hex`      | `Background/Iris`  | `#ede8f5`                |
| `--dark-plum`           | `Text/Primary`     | `#2d202c`                |
| `bg-white/45`           | `Glass/Fill`       | `#ffffff` at 45% opacity |
| `bg-white/30`           | `Glass/Mid`        | `#ffffff` at 30% opacity |
| `border-primary/20`     | `Border/Subtle`    | `#cea277` at 20% opacity |

### Typography Scale

| Tailwind Class            | Figma Style       | Size | Weight |
| ------------------------- | ----------------- | ---- | ------ |
| `text-sm tracking-widest` | `Nav/Item`        | 14px | 500    |
| `text-2xl`                | `Heading/Mobile`  | 24px | 600    |
| `text-3xl`                | `Heading/Tablet`  | 30px | 600    |
| `text-4xl`                | `Heading/Desktop` | 36px | 600    |
| `text-base`               | `Body/Default`    | 16px | 400    |

### Spacing Scale

| Tailwind Class | Figma Token       | Value |
| -------------- | ----------------- | ----- |
| `gap-4`        | `Spacing/Small`   | 16px  |
| `gap-6`        | `Spacing/Medium`  | 24px  |
| `gap-8`        | `Spacing/Large`   | 32px  |
| `p-6`          | `Padding/Card`    | 24px  |
| `p-8`          | `Padding/Section` | 32px  |

### Shape

| Tailwind Class      | Figma Token    | Value  |
| ------------------- | -------------- | ------ |
| `rounded-2xl`       | `Radius/Card`  | 16px   |
| `rounded-full`      | `Radius/Pill`  | 9999px |
| `rounded-[1.25rem]` | `Radius/Glass` | 20px   |
| `rounded-[2.5rem]`  | `Radius/Glow`  | 40px   |

---

## Component → Screen Description Templates

Use these text prompts with `mcp_stitch_generate_screen_from_text`:

### GlassPanel Card

```
A luxury glassmorphism card component with:
- Outer ambient glow (soft beige, large blur radius)
- Purple/gold accent glow layer
- Gradient border (white to gold, diagonal)
- Main translucent panel with heavy backdrop blur
- Inner gradient fill (white at varying opacities)
- Radial highlight accents
Background: light lavender (#ede8f5)
Text: dark plum (#2d202c)
Accent: warm gold (#cea277)
Corner radius: 16px
Padding: 24px
```

### Transparent Header

```
A transparent navigation header for a medical website:
- Fully transparent background, no blur
- Logo on the left
- Navigation links (uppercase, wide letter spacing, small text)
- CTA button (pill-shaped, transparent with subtle gold border)
- Scroll state: remains transparent, no background change
Colors: text dark plum (#2d202c), accent gold (#cea277)
Width: full viewport
Height: 72px
```

### Hero Section

```
A premium medical hero section with:
- Full-width gradient background (light lavender to cashmere)
- Large heading text (dark plum, semibold, responsive sizing)
- Subtle animated gradient overlay
- Call-to-action button (pill shape, gold accent)
- Generous vertical padding (120px top, 80px bottom)
Colors: bg #f0e8ef to #ede8f5, text #2d202c, accent #cea277
```

### Staff Carousel Card

```
A premium doctor profile card with glassmorphism:
- Glass panel background with all 6 layers
- Doctor photo (square, rounded corners)
- Name in semibold dark plum
- Specialty in regular weight
- Gold accent divider line
- Subtle hover lift effect
Card size: 280px wide
Corner radius: 16px
```

---

## Snapshot Format

When saving snapshots (raw or enhanced), record:

```
Snapshot: [TYPE] — [COMPONENT/PAGE NAME]
Date: YYYY-MM-DD HH:MM
Pipeline Step: [step number]
Project ID: [stitch project id]
Screens: [list of screen IDs and names]
Design System: [applied/none] + [design system ID if applied]
Tokens Resolved: [count] / [total]
Unresolved Tokens: [list if any]
Issues: [list if any]
```

---

## Version Label Format

All Figma/Stitch pushes must include a version label:

```
[YYYY-MM-DD] {action} — {scope}
```

Examples:

- `[2026-03-26] Initial sync — Landing page components`
- `[2026-03-26] Enhanced — GlassPanel cards with 6-layer system`
- `[2026-03-26] Variant — A/B header transparency test`

---

## Stitch Model Selection

When calling Stitch tools that accept a model parameter:

| Use Case              | Model            |
| --------------------- | ---------------- |
| High-fidelity screens | `GEMINI_3_1_PRO` |
| Quick iterations      | `GEMINI_3_FLASH` |
| Variant exploration   | `GEMINI_3_FLASH` |

Never use deprecated model IDs.

---

## Error Recovery Patterns

### "Project not found"

→ Call `mcp_stitch_list_projects` to verify ID
→ Create new project if needed

### "Screen not found"

→ Call `mcp_stitch_list_screens` with correct project ID
→ Re-generate screen if missing

### "Design system not applied"

→ Verify design system exists: `mcp_stitch_list_design_systems`
→ Re-apply: `mcp_stitch_apply_design_system`

### "Token not resolved"

→ Check `src/data/themePresets.ts` for current token values
→ Map manually using the token table above
→ Flag unresolved tokens in snapshot report

---

## Integration with AMC Codebase

### Source Files for Extraction

| Component Type | Source Location                        |
| -------------- | -------------------------------------- |
| Glass panels   | `src/components/shared/GlassPanel.tsx` |
| Headers        | `src/components/LandingHeader.tsx`     |
| Staff cards    | `src/components/StaffCarousel.tsx`     |
| Hero sections  | `src/components/Hero.tsx`              |
| Service cards  | `src/components/Services.tsx`          |
| Testimonials   | `src/components/Testimonials.tsx`      |
| Gallery        | `src/components/FeaturedGallery.tsx`   |
| Consultation   | `src/components/ConsultationPage.tsx`  |
| Theme tokens   | `src/data/themePresets.ts`             |

### Design System Validation

After syncing, verify these invariants:

1. All 6 GlassPanel layers are represented
2. Gold accent (#cea277) appears in highlights and CTAs
3. Dark plum (#2d202c) used for primary text
4. Cashmere (#f0e8ef) and Iris (#ede8f5) for backgrounds
5. Pill-shaped buttons with transparent+border style
6. Headers are fully transparent (no filled backgrounds)

---

_Use this skill as the implementation reference when executing the UI-FIGMA agent pipeline. Every token mapping and template here is derived from the AMC production codebase._
