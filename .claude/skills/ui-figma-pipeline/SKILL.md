---
name: ui-figma-pipeline
description: UI-to-Figma pipeline skill for extracting components from code, normalizing Tailwind design tokens to Figma primitives, syncing via MCP Stitch tools, and maintaining versioned design snapshots with full AMC glassmorphism fidelity.
---

# UI-to-Figma Pipeline Skill

Specialized domain skill for the UI-FIGMA agent. Provides implementation details, token mappings, and workflow patterns for bridging the AMC codebase to Figma via MCP Stitch.

Core operating principle: the agent is a design system compiler, not a designer.

- Map existing tokens, do not invent new ones.
- Structure reusable components, do not decorate them ad hoc.
- Reuse component primitives and variants, do not create random one-off frames.

If a value cannot be mapped to an existing token, return `UNMAPPED` instead of guessing.

---

## Master Prompt Contract

Use this base prompt for all pipeline stages:

```
You are a design system compiler that converts structured UI definitions into Figma-compatible components using MCP tools.

SYSTEM CONTEXT:

Figma is the source of truth for design tokens.
Tokens must NEVER be invented.
All colors, spacing, typography must map to existing tokens.
Components must be reusable and variant-driven.

STRICT RULES:

Do NOT invent colors, spacing, or typography.
Always map Tailwind classes → existing design tokens.
Always prefer COMPONENT_SET with VARIANTS over single components.
Always use Auto Layout.
Never flatten hierarchy.
Never generate absolute positioning unless unavoidable.
Ignore animations, runtime logic, and effects unless explicitly requested.

OUTPUT REQUIREMENTS:

Must be structured for MCP tool execution.
Must include component name, variants, layout, and token mappings.
```

---

## Prompt Modules

### 1. Component Extraction Prompt

Use when parsing Storybook stories and React components.

```
Extract a reusable UI component definition from the provided code.

INPUT:

React component
Storybook stories
Tailwind classes

TASK:

Identify component name.
Extract all variants from Storybook.
Convert Tailwind classes into token references:
- bg-* → color tokens
- px/py → spacing tokens
- rounded-* → radius tokens
- text-* → typography tokens
Separate structure from styling.
Ignore animations and effects.

OUTPUT:
{
  "name": "",
  "variants": {},
  "layout": {},
  "tokens": {},
  "children": []
}

STRICT:

Do not include motion, animation, or JS logic.
Do not output raw Tailwind classes.
Return UNMAPPED instead of guessing.
```

### 2. Figma Generation Prompt

Use when converting a normalized component definition into Stitch/Figma structures.

```
Generate a Figma component using MCP tools.

INPUT:

component definition
design tokens

TASK:

Create a COMPONENT_SET.
Add variants based on input.
Apply Auto Layout:
- horizontal for buttons
- vertical for stacked content
Map tokens:
- colors → fill styles
- spacing → padding/gap
- typography → text styles
- radius → corner radius
Ensure proper naming, reusable structure, and clean hierarchy.

OUTPUT:
Structured MCP tool-call plan for component-set creation, auto layout, text creation, and style application.

STRICT:

No absolute positioning.
No inline colors.
No flattened layers.
```

### 3. Visual Enhancement Prompt

Use after the component already exists and token mapping is resolved.

```
Enhance the visual quality of the component WITHOUT breaking the design system.

INPUT:

existing component
design tokens

TASK:

Improve spacing consistency.
Improve alignment and hierarchy.
Enhance contrast using existing tokens only.
Refine typography scale.

OPTIONAL:

subtle shadows from tokens
gradients only if already defined

DO NOT:

introduce new colors
change component structure
remove variants

OUTPUT:
Updated token usage and layout adjustments.

STRICT:
This is refinement, not redesign.
```

### 4. Page Composition Prompt

Use only after the component library exists.

```
Compose a page layout using existing Figma components.

INPUT:

page structure from code
available components
design tokens

TASK:

Map layout sections:
- hero
- content blocks
- navigation
- footer
Use ONLY existing components.
Do not create new ones.
Apply Auto Layout for page structure:
- vertical stacking
- consistent spacing
Maintain hierarchy:
- section → container → component instances

OUTPUT:
MCP tool calls using component instances.

STRICT:

No raw frames when a component exists.
No duplicate components.
```

## Compiler Techniques

### Constraint Injection

If a value cannot be mapped to an existing token, return `UNMAPPED` instead of guessing.

### Token Binding Layer

Force token mappings into an explicit machine-readable layer, for example:

```json
{
    "bg-primary": "token.color.primary",
    "px-8": "token.spacing.lg"
}
```

### Variant Normalization

Normalize loose labels into formal variant axes, for example:

```json
{
    "size": ["sm", "md", "lg"],
    "variant": ["primary", "secondary"]
}
```

### Layout Inference Rules

- Button → horizontal auto layout
- Card → vertical auto layout
- Navbar → horizontal + space-between

### Failure Patterns

- Avoid prompts like "make it look modern".
- Avoid prompts like "improve UI" without constraints.
- Do not mix extraction and generation in a single step.
- Do not bypass token normalization.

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

When extracting, convert classes to token references and retain the original class only as trace metadata outside the reusable component definition. The component definition itself should contain token references, not raw Tailwind utility strings.

### Colors

| Tailwind / CSS Variable | Figma Token Name     | Hex                      |
| ----------------------- | -------------------- | ------------------------ |
| `--beige-richest-hex`   | `Primary/Gold`       | `#cea378`                |
| `--beige-cashmere-hex`  | `Background/Light`   | `#e4dde2`                |
| `--beige-iris-hex`      | `Background/Iris`    | `#eae4ec`                |
| `--dark-plum`           | `Text/Primary`       | `#2e192b`                |
| `--glass-violet`        | `Border/GlassAccent` | `#8b5cf6` at 20% opacity |
| `bg-white/45`           | `Glass/Fill`         | `#ffffff` at 45% opacity |
| `bg-white/30`           | `Glass/Mid`          | `#ffffff` at 30% opacity |
| `border-primary/20`     | `Border/Subtle`      | `#cea378` at 20% opacity |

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
A premium luxury glassmorphism card for a high-end medical aesthetics clinic.
Minimalist yet visually striking — maximum visual impact with restrained elegance.
- Outer ambient glow (soft champagne, large blur radius, ethereal)
- Purple/gold accent glow layer (subtle violet luminescence)
- Purple glass-like border frame: 1px solid rgba(139, 92, 246, 0.20) with
  inner gradient overlay (white to light gold, diagonal)
- Main translucent panel with heavy backdrop blur (frosted crystal effect)
- Inner gradient fill (white at varying opacities, luminous depth)
- Radial highlight accents (soft white apex, warm gold at base)
Background: light lavender (#eae4ec)
Text: soft plum (#2e192b)
Accent: champagne gold (#cea378)
Glass border: violet (#8b5cf6) at 20% opacity
Corner radius: 16px
Padding: 24px
Aesthetic: ultra-premium, spa-like serenity, clean open space
```

### Transparent Header

```
A transparent navigation header for a luxury medical aesthetics clinic.
Minimalist, weightless, premium — no visual clutter.
- Fully transparent background, no blur
- Logo on the left (refined, thin weight)
- Navigation links (uppercase, wide letter spacing, small text)
- CTA button (pill-shaped, transparent with subtle violet glass border
  and champagne gold text on hover)
- Scroll state: remains transparent, no background change
Colors: text soft plum (#2e192b), accent champagne gold (#cea378)
Glass border accent: violet (#8b5cf6) at 15% opacity
Width: full viewport
Height: 72px
Aesthetic: invisible luxury, floating navigation
```

### Hero Section

```
A premium luxury hero section for a high-end medical aesthetics clinic.
Maximize visual impact through elegant restraint — vast open space, soft luminosity.
- Full-width gradient background (soft lavender #eae4ec to warm cashmere #e4dde2)
- Large heading text (soft plum #2e192b, semibold, responsive sizing)
- Subtle animated gradient overlay (champagne-to-violet, near-invisible)
- Call-to-action button (pill shape, champagne gold #cea378 accent,
  subtle purple glass border on hover)
- Generous vertical padding (120px top, 80px bottom)
- Floating, spa-like atmosphere with maximum breathing room
Colors: bg #e4dde2 to #eae4ec, text #2e192b, accent #cea378
Glass accent: violet (#8b5cf6) at 15-20% opacity
Aesthetic: serene, editorial, luxury spa
```

### Staff Carousel Card

```
A luxury physician profile card with glassmorphism for a premium medical clinic.
Clean, editorial layout — let the physician image and name dominate.
- Glass panel background with all 6 layers
- Purple glass-like border: 1px solid rgba(139, 92, 246, 0.18)
- Doctor photo (square, rounded corners, soft shadow)
- Name in semibold soft plum (#2e192b)
- Specialty in regular weight (muted)
- Champagne gold (#cea378) accent divider line
- Subtle hover lift effect with violet glow intensification
Card size: 280px wide
Corner radius: 16px
Aesthetic: refined, trustworthy, minimalist luxury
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
2. Champagne gold (#cea378) appears in highlights and CTAs
3. Soft plum (#2e192b) used for primary text
4. Cashmere (#e4dde2) and Iris (#eae4ec) for backgrounds
5. Purple glass border (rgba(139, 92, 246, 0.20)) present on main panel frames
6. Pill-shaped buttons with transparent+border style (violet glass or gold accent)
7. Headers are fully transparent (no filled backgrounds)
8. Premium minimalist aesthetic — generous whitespace, no visual clutter

---

_Use this skill as the implementation reference when executing the UI-FIGMA agent pipeline. Every token mapping and template here is derived from the AMC production codebase._
