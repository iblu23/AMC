# Theme Configuration Engine

Full-stack visual theme editor for Art Medical Center, accessible at `/theme-editor`.

---

## Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [File Map](#file-map)
- [Design Token System](#design-token-system)
  - [HSLColor](#hslcolor)
  - [ColorPalette](#colorpalette)
  - [SemanticColors](#semanticcolors)
  - [SurfaceConfig](#surfaceconfig)
  - [BackgroundEffects](#backgroundeffects)
  - [TypographyConfig](#typographyconfig)
  - [ComponentColors](#componentcolors)
  - [StatefulColors](#statefulcolors)
  - [ThemeConfig (Root)](#themeconfig-root)
- [Theme Presets](#theme-presets)
- [State Management](#state-management)
  - [ThemeConfigContext](#themeconfigcontext)
  - [CSS Variable Injection](#css-variable-injection)
  - [Persistence](#persistence)
  - [Context API](#context-api)
- [Editor UI](#editor-ui)
  - [Main Page Layout](#main-page-layout)
  - [Editor Tabs](#editor-tabs)
  - [Shared UI Components](#shared-ui-components)
  - [Editor Panels](#editor-panels)
- [Multi-Page Live Preview](#multi-page-live-preview)
  - [Preview Architecture](#preview-architecture)
  - [Preview Toolbar](#preview-toolbar)
  - [Preview Pages](#preview-pages)
  - [Preview Styling Engine](#preview-styling-engine)
  - [Blueprint Mode](#blueprint-mode)
  - [Component Isolation (Focus Mode)](#component-isolation-focus-mode)
  - [Viewport Toggles](#viewport-toggles)
- [Data Integration](#data-integration)
- [Utilities](#utilities)
  - [Color Conversions](#color-conversions)
  - [WCAG Contrast Checking](#wcag-contrast-checking)
- [Import / Export](#import--export)
- [Routing & App Integration](#routing--app-integration)
- [Extending the Theme Editor](#extending-the-theme-editor)

---

## Overview

The Theme Configuration Engine is a real-time visual editor that lets designers and developers manipulate every design token of the AMC website — colors, surfaces, backgrounds, typography, component-specific styles, and interactive states — with instant live preview.

**Key capabilities:**

- **7 design token categories** — palette, semantic, surfaces, background effects, typography, component scoping, stateful colors
- **4 built-in presets** — Light, Dark, Midnight, Cyberpunk
- **Multi-page live preview** — 5 pages (Home, About, Services, Contact, Dashboard) populated with real frontend data
- **Viewport responsive testing** — Desktop, Tablet (768px), Mobile (375px)
- **Blueprint Mode** — structural inspector showing div boundaries, padding, and margins
- **Component Isolation** — focus on individual components (Navbar, Hero, Cards, Footer, Sidebar, Form, Table)
- **WCAG contrast checking** — real-time AA/AAA compliance badges on every color picker
- **Import/Export** — JSON and CSS variable export, JSON import
- **LocalStorage persistence** — theme survives page reloads

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        ThemeEditor Page                         │
│  ┌──────────────────────┐  ┌──────────────────────────────────┐ │
│  │   Editor Sidebar     │  │      MultiPagePreview            │ │
│  │  ┌────────────────┐  │  │  ┌────────────────────────────┐  │ │
│  │  │ Tab Bar        │  │  │  │ PreviewToolbar             │  │ │
│  │  ├────────────────┤  │  │  ├────────────────────────────┤  │ │
│  │  │ Active Panel   │  │  │  │ Viewport Container         │  │ │
│  │  │ (one of 6)     │  │  │  │  ┌──────────────────────┐  │  │ │
│  │  │                │  │  │  │  │ PreviewNavbar        │  │  │ │
│  │  │                │  │  │  │  ├──────────────────────┤  │  │ │
│  │  │                │  │  │  │  │ PageContent          │  │  │ │
│  │  │                │  │  │  │  │ (Home/About/...)     │  │  │ │
│  │  │                │  │  │  │  ├──────────────────────┤  │  │ │
│  │  │                │  │  │  │  │ PreviewFooter        │  │  │ │
│  │  └────────────────┘  │  │  │  └──────────────────────┘  │  │ │
│  │  Theme Info Footer   │  │  └────────────────────────────┘  │ │
│  └──────────────────────┘  └──────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
                              │
                    ThemeConfigContext
                    (React Context + CSS Variable Injection)
                              │
                    ┌─────────┴─────────┐
                    │   ThemeConfig      │
                    │   (Design Tokens)  │
                    └─────────┬─────────┘
                              │
                    ┌─────────┴─────────┐
                    │   LocalStorage     │
                    └───────────────────┘
```

**Data flow:** Editor panels call `updateTheme()` → Context updates state → `useEffect` injects CSS variables into `:root` → Preview re-renders with new `theme` object → LocalStorage persists.

---

## File Map

```
src/
├── types/
│   └── theme.ts                          # All TypeScript interfaces for design tokens
├── utils/
│   └── themeContrast.ts                  # HSL/RGB/Hex converters, WCAG contrast checker
├── data/
│   └── themePresets.ts                   # 4 preset theme configurations
├── contexts/
│   └── ThemeConfigContext.tsx             # React Context provider, CSS injection, persistence
├── pages/
│   └── ThemeEditor.tsx                   # Main editor page (split layout, top bar, tabs)
└── components/
    └── theme-editor/
        ├── ColorPickerField.tsx           # Reusable color picker with hex input + HSL sliders + contrast badge
        ├── SliderField.tsx                # Reusable range slider with label + value display
        ├── EditorSection.tsx              # Collapsible section wrapper with icon + title
        ├── ColorPalettePanel.tsx          # Core palette + semantic colors editor
        ├── SurfacePanelEditor.tsx         # Base layer, elevated panel, glassmorphism editor
        ├── BackgroundEffectsPanel.tsx     # Background type selector + gradient/noise/pattern editors
        ├── TypographyPanel.tsx            # Text colors, text shadow, barrier effect editor
        ├── ComponentScopingPanel.tsx      # Navbar, footer, sidebar, cards component-level styling
        ├── StatefulColorsPanel.tsx        # Hover, active, focus state configuration
        ├── LivePreview.tsx                # Legacy single-page preview (replaced by MultiPagePreview)
        └── preview/
            ├── types.ts                   # PreviewPage, ViewportSize, FocusTarget types + constants
            ├── previewStyles.ts           # Styling engine: hslStr, background builders, component style getters, Blueprint CSS
            ├── PreviewToolbar.tsx          # Page switcher, viewport toggles, blueprint toggle, focus dropdown
            ├── MultiPagePreview.tsx        # Main preview orchestrator: navbar, footer, page routing, viewport frame
            └── pages/
                ├── HomePage.tsx            # Home preview — hero, specialties, about, team, gallery, testimonials, semantic states
                ├── AboutPage.tsx           # About preview — hero, stats, safety, full team, certifications
                ├── ServicesPage.tsx        # Services preview — featured procedures, procedure categories
                ├── ContactPage.tsx         # Contact preview — contact info, form, available doctors, map
                └── DashboardPage.tsx       # Dashboard preview — stats, procedure chart, reviews, news, bookings table
```

---

## Design Token System

All types are defined in `src/types/theme.ts`.

### HSLColor

The fundamental color unit used throughout the system.

```typescript
interface HSLColor {
  h: number;  // Hue: 0–360
  s: number;  // Saturation: 0–100
  l: number;  // Lightness: 0–100
  a?: number; // Alpha: 0–1 (optional)
}
```

### ColorPalette

15 core color tokens that define the site's visual identity.

| Token | Purpose |
|---|---|
| `primary` / `primaryForeground` | Brand color and its contrasting text |
| `secondary` / `secondaryForeground` | Supporting color pair |
| `accent` / `accentForeground` | Highlight/emphasis color pair |
| `warm` / `warmForeground` | Warm accent (used for decorative elements, ratings, gradients) |
| `muted` / `mutedForeground` | Subdued backgrounds and text |
| `background` / `foreground` | Page-level background and default text |
| `border` | Default border color |
| `card` / `cardForeground` | Card surface and text |

### SemanticColors

8 tokens for feedback states:

| Token | Purpose |
|---|---|
| `success` / `successForeground` | Positive feedback (confirmations, completed) |
| `warning` / `warningForeground` | Caution states (pending, attention needed) |
| `error` / `errorForeground` | Error/destructive states (cancelled, failed) |
| `info` / `infoForeground` | Informational states (tips, notices) |

### SurfaceConfig

Three-tier surface system for layered UI depth:

```typescript
interface SurfaceConfig {
  baseLayer: {
    color: HSLColor;
    opacity: number;        // 0–1
  };
  elevatedPanel: {
    color: HSLColor;
    opacity: number;        // 0–1
    blur: number;           // Backdrop blur in px
    elevation: number;      // 0–5, controls shadow depth
  };
  glassmorphism: {
    color: HSLColor;
    opacity: number;        // 0–1
    blur: number;           // Backdrop blur in px
    borderOpacity: number;  // White border opacity
    saturation: number;     // Backdrop saturation multiplier
  };
}
```

### BackgroundEffects

6 background types with full configurability:

| Type | Configuration |
|---|---|
| `solid` | Single `solidColor` |
| `linear-gradient` | `angle` (degrees) + array of `{ color, position }` stops |
| `radial-gradient` | `shape` (circle/ellipse) + `position` (x,y %) + stops |
| `mesh-gradient` | Array of `{ color, position: {x,y} }` stops + `animated` flag + `speed` |
| `noise` | `opacity`, `scale`, `animated` — uses SVG feTurbulence |
| `svg-pattern` | `pattern` (dots/grid/diagonal/hexagons/waves/crosses) + `color`, `opacity`, `scale` |

### TypographyConfig

Text color tokens and two special effects:

```typescript
interface TypographyConfig {
  headingColor: HSLColor;
  bodyColor: HSLColor;
  linkColor: HSLColor;
  linkHoverColor: HSLColor;
  textShadow: {
    enabled: boolean;
    color: HSLColor;
    x: number;       // Horizontal offset (px)
    y: number;       // Vertical offset (px)
    blur: number;    // Blur radius (px)
  };
  barrierEffect: {
    enabled: boolean;
    type: 'shadow' | 'outline' | 'glow';
    color: HSLColor;
    intensity: number;  // 0–1
  };
}
```

**Barrier Effect types:**
- **shadow** — Soft drop shadow behind text (`0 2px Npx color`)
- **outline** — 4-directional 1px text stroke
- **glow** — Double-layer neon glow effect

### ComponentColors

Per-component styling overrides for 4 key UI regions:

| Component | Properties |
|---|---|
| **Navbar** | `background`, `backgroundOpacity`, `blur`, `text`, `borderColor`, `borderGlow`, `borderGlowColor` |
| **Footer** | `background`, `backgroundOpacity`, `text`, `borderColor` |
| **Sidebar** | `background`, `backgroundOpacity`, `text`, `activeItem` |
| **Cards** | `background`, `backgroundOpacity`, `text`, `borderColor`, `borderGlow`, `borderGlowColor`, `barrierShadow` (enabled, color, spread, blur) |

### StatefulColors

Interactive state modifiers:

```typescript
interface StatefulColors {
  hover: {
    brightness: number;  // CSS filter brightness (0.5–1.5)
    scale: number;       // CSS transform scale (0.9–1.15)
  };
  active: {
    brightness: number;
    scale: number;
  };
  focus: {
    ringColor: HSLColor;
    ringWidth: number;   // px
    ringOffset: number;  // px
  };
}
```

### ThemeConfig (Root)

The complete theme object:

```typescript
interface ThemeConfig {
  id: string;
  name: string;
  description: string;
  version: string;
  colors: ColorPalette;
  semantic: SemanticColors;
  surfaces: SurfaceConfig;
  backgroundEffects: BackgroundEffects;
  typography: TypographyConfig;
  components: ComponentColors;
  stateful: StatefulColors;
}
```

---

## Theme Presets

Defined in `src/data/themePresets.ts`. Four presets ship by default:

| Preset | Description | Background Type | Key Characteristics |
|---|---|---|---|
| **Light** | Warm, elegant light theme matching AMC brand | Linear gradient | Warm beige tones (`h:30`), white cards, subtle shadows |
| **Dark** | Sophisticated dark theme with warm accents | Radial gradient | Dark brown-black base, warm gold accents preserved |
| **Midnight** | Deep blue-black with cool undertones | Animated mesh gradient | Blue palette (`h:220`), neon glow barriers, glowing borders |
| **Cyberpunk** | Neon-infused dark theme with electric accents | Animated mesh gradient | Magenta primary (`h:320`), cyan accent (`h:170`), heavy glow effects |

All presets share the same `baseStateful` configuration for hover/active/focus states.

**API:**
```typescript
import { themePresets, presetList, getDefaultTheme } from '@/data/themePresets';

themePresets['dark']           // Full ThemeConfig for dark preset
presetList                     // Array of { id, name, description } for UI
getDefaultTheme()              // Returns deep clone of light preset
```

---

## State Management

### ThemeConfigContext

Defined in `src/contexts/ThemeConfigContext.tsx`. Wraps the entire app via `<ThemeConfigProvider>` in `main.tsx`.

### CSS Variable Injection

On every theme change, `injectCSSVariables(theme)` sets **40+ CSS custom properties** on `:root`:

| Category | Variables |
|---|---|
| Core palette | `--primary`, `--primary-foreground`, `--secondary`, `--accent`, `--warm`, `--muted`, `--background`, `--foreground`, `--border`, `--card`, etc. |
| Semantic | `--success`, `--warning`, `--error`, `--info` + foregrounds |
| Surfaces | `--surface-base-opacity`, `--surface-elevated-*`, `--surface-glass-*` |
| Components | `--navbar-bg`, `--navbar-blur`, `--footer-bg`, `--card-bg`, `--card-border` |
| Stateful | `--hover-brightness`, `--hover-scale`, `--active-*`, `--focus-ring-*` |
| RGB helpers | `--primary-rgb`, `--primary-shadow`, `--warm-rgb` |
| Typography | `--heading-color`, `--body-color`, `--link-color`, `--text-shadow` |

### Persistence

- **Storage keys:** `amc-theme-config` (full JSON), `amc-active-preset` (preset ID or `'custom'`)
- Loads from LocalStorage on mount, saves on every change
- Gracefully handles parse errors and storage-full scenarios

### Context API

```typescript
const {
  theme,           // Current ThemeConfig object
  activePresetId,  // 'light' | 'dark' | 'midnight' | 'cyberpunk' | 'custom'
  setTheme,        // Replace entire theme (marks as 'custom')
  updateTheme,     // Functional updater: (prev) => next (marks as 'custom')
  applyPreset,     // Apply a preset by ID
  resetToDefault,  // Reset to light preset
  exportTheme,     // (format: 'json' | 'css') => string
  importTheme,     // (json: string) => boolean (success/fail)
} = useThemeConfig();
```

---

## Editor UI

### Main Page Layout

`src/pages/ThemeEditor.tsx` renders a full-screen split layout:

```
┌─────────────────────────────────────────────────┐
│ Top Bar: Logo | Preset Buttons | Actions | Back │
├─────────────────────────────────────────────────┤
│ [Export Panel - collapsible]                     │
├──────────────────┬──────────────────────────────┤
│ Editor (480px)   │ Live Preview (flex-1)        │
│ ┌──────────────┐ │                              │
│ │ Tab Bar      │ │                              │
│ ├──────────────┤ │                              │
│ │ Panel Content│ │                              │
│ │ (scrollable) │ │                              │
│ ├──────────────┤ │                              │
│ │ Theme Info   │ │                              │
│ └──────────────┘ │                              │
└──────────────────┴──────────────────────────────┘
```

The editor sidebar is **collapsible** via the `PanelLeftClose` / `PanelLeft` toggle.

### Editor Tabs

6 tabs, each rendering a dedicated panel:

| Tab | Panel Component | What It Edits |
|---|---|---|
| **Colors** | `ColorPalettePanel` | 15 core palette colors + 8 semantic colors |
| **Surfaces** | `SurfacePanelEditor` | Base layer, elevated panel, glassmorphism |
| **Effects** | `BackgroundEffectsPanel` | Background type + type-specific configuration |
| **Type** | `TypographyPanel` | Heading/body/link colors, text shadow, barrier effect |
| **Scope** | `ComponentScopingPanel` | Navbar, footer, sidebar, cards component styles |
| **States** | `StatefulColorsPanel` | Hover, active, focus interactive states |

### Shared UI Components

#### `ColorPickerField`

Reusable color input with:
- Native `<input type="color">` picker
- Hex text input with validation
- HSL sliders (H: 0–360, S: 0–100, L: 0–100)
- Optional alpha slider
- **WCAG contrast badge** when `contrastAgainst` prop is provided — shows ratio + AA/AAA level

```tsx
<ColorPickerField
  label="Primary"
  value={theme.colors.primary}
  onChange={(c) => updateColor('primary', c)}
  contrastAgainst={theme.colors.primaryForeground}
/>
```

#### `SliderField`

Range input with label and formatted value display:

```tsx
<SliderField
  label="Backdrop Blur"
  value={24}
  onChange={(v) => /* ... */}
  min={0}
  max={40}
  unit="px"
  step={1}
/>
```

#### `EditorSection`

Collapsible accordion section with icon:

```tsx
<EditorSection title="Core Palette" icon={<Palette />} defaultOpen>
  {/* children */}
</EditorSection>
```

### Editor Panels

#### ColorPalettePanel

Two collapsible sections:
1. **Core Palette** — 15 color pairs in a 2-column grid, each with contrast checking against its foreground/background counterpart
2. **Semantic Colors** — 8 feedback state colors with contrast checking

#### SurfacePanelEditor

Two collapsible sections:
1. **Surface Layers** — Base layer (color + opacity), Elevated panel (color, opacity, blur, elevation), separated by dividers
2. **Glassmorphism** — Color, opacity, blur, border opacity, saturation

#### BackgroundEffectsPanel

- **Type selector** dropdown with 6 options
- **Dynamic sub-editors** based on selected type:
  - Solid: single color picker
  - Linear gradient: angle slider + dynamic color stop list (add/remove)
  - Radial gradient: shape toggle + position sliders + color stops
  - Mesh gradient: 4 positioned color stops + animation toggle + speed slider
  - Noise: opacity, scale, animation toggle
  - SVG Pattern: pattern selector (6 patterns) + color, opacity, scale

#### TypographyPanel

- Heading, body, link, link-hover color pickers (with contrast against background)
- **Text Shadow** section: enable toggle, color, X/Y offset, blur
- **Barrier Effect** section: enable toggle, type selector (shadow/outline/glow), color, intensity

#### ComponentScopingPanel

Four collapsible sections (Navbar, Footer, Sidebar, Cards), each with component-specific controls:
- Background color + opacity
- Text color
- Border color
- Navbar: backdrop blur, border glow toggle + glow color
- Cards: border glow + barrier shadow (enabled, color, spread, blur)

#### StatefulColorsPanel

Three sections:
- **:hover** — brightness (0.5–1.5), scale (0.9–1.15)
- **:active** — brightness, scale
- **:focus** — ring color, ring width (0–5px), ring offset (0–5px)

---

## Multi-Page Live Preview

### Preview Architecture

`MultiPagePreview.tsx` is the orchestrator. It manages:

1. **Preview state** — active page, viewport size, blueprint mode, focus target
2. **Background rendering** — builds CSS from `theme.backgroundEffects` (gradients, patterns, noise)
3. **Navbar / Footer** — rendered as internal components with real navigation items
4. **Page routing** — switches between 5 page components based on `activePage`
5. **Style injection** — Blueprint CSS, focus isolation CSS, noise animation keyframes

### Preview Toolbar

`PreviewToolbar.tsx` provides 4 control groups:

| Control | Options | Visual |
|---|---|---|
| **Page Switcher** | Home, About, Services, Contact, Dashboard | Icon + label buttons |
| **Viewport Toggles** | Desktop (full), Tablet (768px), Mobile (375px) | Device icons |
| **Blueprint Mode** | On/Off toggle | Grid icon with highlight |
| **Component Focus** | Dropdown: Full Page, Navbar, Hero, Cards, Footer, Sidebar, Form, Table | Focus icon with dropdown |

### Preview Pages

All pages consume real frontend data instead of hardcoded mocks:

#### HomePage
- **Hero** — Glass panel with decorative gradient lines, CTA buttons (mirrors `Hero.tsx`)
- **Specialties Grid** — 6 services from `servicesData` with mapped icons
- **About Section** — Glass panel (mirrors `AboutSection.tsx`)
- **Team Preview** — Top 3 doctors from `staffData` with initials, specialty, experience
- **Gallery** — 6 images from `galleryImages`
- **Testimonials** — Top 3 from `testimonialsData` with ratings
- **Semantic States** — Success/Warning/Error/Info badges
- **Interactive States** — Default/:hover/:active/:focus button demos
- **Links** — Link color + hover color demo

#### AboutPage
- **Hero** — "Nasze Centrum" glass panel
- **Stats** — Dynamically computed: staff count, specializations, max experience, unique languages
- **Safety & Technology** — Glass panel with value tags
- **Full Team** — All `staffData` entries with name, title, specialty, experience, languages
- **Certifications** — Elevated panel listing staff certifications

#### ServicesPage
- **Hero** — "Zabiegi" glass panel with category/service counts
- **Featured Procedures** — `featuredProceduresData` with real images
- **Procedure Categories** — All `procedureCategories` with subcategory tags and item counts

#### ContactPage
- **Hero** — "Kontakt" glass panel
- **Contact Info** — Real address, phone, email, hours (mirrors `ContactInfo.tsx`)
- **Social Links** — Facebook, Instagram icons
- **Contact Form** — Name, email, message fields with focus ring demo
- **Available Doctors** — Filtered from `staffData`
- **Map Placeholder** — With real address

#### DashboardPage
- **Stats Grid** — Staff count, total procedures, testimonial count + avg rating, gallery + news counts
- **Procedure Chart** — Bar chart from `procedureCategories` item counts
- **Recent Reviews** — Latest `testimonials` with star ratings
- **News Feed** — `newsItems` with real images and dates
- **Bookings Table** — Derived from `staffData` with status badges (semantic colors)

### Preview Styling Engine

`previewStyles.ts` provides all styling functions consumed by preview components:

| Function | Purpose |
|---|---|
| `hslStr(color)` | Convert HSLColor to `hsl()` / `hsla()` CSS string |
| `hslStrAlpha(color, alpha)` | Convert HSLColor to `hsla()` with explicit alpha |
| `buildBackgroundCSS(theme)` | Generate `React.CSSProperties` for the active background effect |
| `buildSvgPatternStyle(theme)` | Generate inline SVG pattern as `backgroundImage` |
| `buildNoiseStyle(theme)` | Generate SVG noise texture with optional animation |
| `getBarrierStyle(theme)` | Generate `textShadow` CSS for the active barrier effect |
| `getCardShadow(theme)` | Generate card box-shadow string |
| `getGlassStyle(theme)` | Generate glassmorphism CSS (background, backdrop-filter, border) |
| `getElevatedStyle(theme)` | Generate elevated panel CSS (background, blur, shadow) |
| `getNavStyle(theme)` | Generate navbar CSS (background, blur, border, glow) |
| `getCardStyle(theme)` | Generate card CSS (background, border, shadow, glow, blur) |
| `getFooterStyle(theme)` | Generate footer CSS (background, text, border) |
| `BLUEPRINT_CSS` | CSS string for blueprint mode overlays |

### Blueprint Mode

When enabled, injects CSS that:
- Outlines every element with a blue border (`rgba(59, 130, 246, 0.35)`)
- Highlights hovered elements with stronger border + subtle blue background
- Labels `[data-bp]` elements with their component name (positioned badge)
- Shows padding boundaries in green (`box-shadow inset`)
- Shows margin boundaries in orange (`box-shadow`)

### Component Isolation (Focus Mode)

When a focus target is selected (e.g., "Cards"):
- All non-matching `<section>` elements are dimmed (15% opacity, grayscale, no pointer events)
- The matching section gets a purple ring highlight with glow shadow
- Navbar and footer visibility is controlled independently

### Viewport Toggles

| Viewport | Width | Border Radius |
|---|---|---|
| Desktop | Full width (no constraint) | None |
| Tablet | 768px | 12px |
| Mobile | 375px | 20px (device-like) |

A label bar shows the pixel width and viewport name when not in desktop mode.

---

## Data Integration

The preview pages pull real data from these frontend data files:

| Data Source | File | Used In |
|---|---|---|
| Services | `src/data/servicesData.tsx` | HomePage (specialties), AboutPage (stats), ServicesPage (counts), DashboardPage (stats) |
| Staff | `src/data/staffData.ts` | HomePage (team), AboutPage (full team + certs), ContactPage (available doctors), DashboardPage (bookings) |
| Testimonials | `src/data/testimonialsData.ts` | HomePage (reviews), DashboardPage (sidebar) |
| Gallery | `src/data/galleryImages.ts` | HomePage (gallery grid), DashboardPage (media count) |
| Procedures | `src/data/procedureData.ts` | ServicesPage (categories), DashboardPage (chart) |
| Featured | `src/data/featuredProcedures.ts` | ServicesPage (featured cards with images) |
| News | `src/data/newsData.ts` | DashboardPage (news feed with images) |

The navbar mirrors `LandingHeader.tsx` navigation items (8 links + language switcher + CTA).
The footer mirrors `Footer.tsx` structure (4-column grid: brand, navigation, procedures, contact).

---

## Utilities

### Color Conversions

Defined in `src/utils/themeContrast.ts`:

| Function | Signature | Purpose |
|---|---|---|
| `hslToRgb` | `(HSLColor) → {r, g, b}` | HSL to RGB (0–255) |
| `rgbToHsl` | `(r, g, b) → HSLColor` | RGB to HSL |
| `hexToHsl` | `(hex: string) → HSLColor` | Hex string to HSL |
| `hslToHex` | `(HSLColor) → string` | HSL to hex string (e.g., `#b29b89`) |
| `hslToCssVar` | `(HSLColor) → string` | HSL to CSS variable format (`30 22% 63%`) |

### WCAG Contrast Checking

| Function | Purpose |
|---|---|
| `relativeLuminance(hsl)` | Calculate WCAG 2.1 relative luminance |
| `contrastRatio(color1, color2)` | Calculate contrast ratio between two colors |
| `checkContrast(fg, bg)` | Full WCAG check → `ContrastResult` with ratio, AA, AAA, level |
| `suggestAccessibleColor(bg, targetRatio?)` | Suggest black or white foreground for accessibility |

**ContrastResult:**
```typescript
interface ContrastResult {
  ratio: number;           // e.g., 4.52
  aa: boolean;             // ≥ 4.5:1
  aaLarge: boolean;        // ≥ 3:1
  aaa: boolean;            // ≥ 7:1
  aaaLarge: boolean;       // ≥ 4.5:1
  level: 'fail' | 'AA Large' | 'AA' | 'AAA';
}
```

---

## Import / Export

### Export

Two formats available from the top bar:

- **JSON** — Full `ThemeConfig` object, pretty-printed. File: `theme-{name}.json`
- **CSS** — `:root` block with all CSS custom properties. File: `theme-{name}.css`

Both can be downloaded as files or copied to clipboard.

### Import

- Click the upload icon in the top bar
- Select a `.json` file
- The system validates that the JSON contains `colors`, `semantic`, and `surfaces` keys
- On success, the theme is applied and marked as `'custom'`
- On failure, an error message is displayed

---

## Routing & App Integration

- **Route:** `/theme-editor` (defined in `App.tsx`)
- **Layout:** Full-screen overlay (`fixed inset-0 z-50`) — hides the site header, footer, and partners bar
- **Provider:** `ThemeConfigProvider` wraps the entire app in `main.tsx`, so CSS variables are available globally
- **Navigation:** "← Back to Site" link in the top bar returns to `/`

---

## Extending the Theme Editor

### Adding a New Design Token

1. Add the type to `src/types/theme.ts`
2. Add default values to all 4 presets in `src/data/themePresets.ts`
3. Add CSS variable injection in `ThemeConfigContext.tsx` → `injectCSSVariables()`
4. Add CSS export in `ThemeConfigContext.tsx` → `generateCSSExport()`
5. Create or extend an editor panel in `src/components/theme-editor/`
6. Use the token in preview via `previewStyles.ts` helper functions

### Adding a New Preview Page

1. Add the page key to `PreviewPage` type in `preview/types.ts`
2. Add label to `PAGE_LABELS`
3. Create the page component in `preview/pages/`
4. Add the case to `PageContent` switch in `MultiPagePreview.tsx`
5. Add an icon to `PAGE_ICONS` in `PreviewToolbar.tsx`

### Adding a New Theme Preset

1. Define the `ThemeConfig` object in `src/data/themePresets.ts`
2. Add the ID to the `ThemePresetId` union type in `src/types/theme.ts`
3. Add to `themePresets` record and `presetList` array

### Adding a New Focus Target

1. Add the target to `FocusTarget` type in `preview/types.ts`
2. Add label to `FOCUS_LABELS`
3. Add to `FOCUS_OPTIONS` array in `PreviewToolbar.tsx`
4. Use `data-bp="your-target"` on the relevant `<section>` in preview pages
