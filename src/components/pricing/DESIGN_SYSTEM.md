# Pricing Header — Design System Document

> Canonical token authority: `DESIGN.md`
> Implementation reference: `src/components/pricing/`

---

## 1. Overview

The **Transparent Treatment Pricing** header is a self-contained glassmorphism panel that sits above the procedure price list. It replaces the former dropdown-based doctor filter and "Expand List" button with a profile-picture doctor selection strip and info cards.

### Component hierarchy

```
PricingHeaderPanel
├── Title section (eyebrow badge + "Transparent Treatment Pricing" heading)
├── FilterInfoCard ×4 (categories, procedures, physicians, currency)
├── Controls row (ProcedureSearchBar + CurrencySelector)
├── DoctorSelectionCards
│   ├── AllDoctorsCard
│   └── DoctorAvatarCard ×N
└── Active filter pills bar (conditional)
```

---

## 2. Typography Scale

| Role            | Size                              | Weight | Line-height | Letter-spacing | Family   |
| --------------- | --------------------------------- | ------ | ----------- | -------------- | -------- |
| Title           | `clamp(1.5rem, 3vw, 2.25rem)`     | 700    | 1.1         | −0.03em        | Display  |
| Subtitle        | `clamp(0.875rem, 1.5vw, 0.94rem)` | 400    | 1.6         | 0.01em         | Body     |
| Eyebrow / Label | `0.625rem` (10px)                 | 700    | 1.4         | 0.18em         | Body, UC |
| Card value      | `clamp(1rem, 1.5vw, 1.2rem)`      | 900    | 1.0         | —              | Display  |
| Card detail     | `clamp(0.625rem, 1vw, 0.69rem)`   | 400    | 1.5         | —              | Body     |
| Doctor name     | `0.8125rem` (13px)                | 600    | 1.3         | −0.01em        | Body     |
| Doctor spec     | `0.6875rem` (11px)                | 500    | 1.4         | 0.02em         | Body     |
| Search input    | `0.875rem` (14px)                 | 400    | 1.5         | —              | Body     |

### Font families

- **Display**: Josefin Sans → Proxima Nova → system sans-serif
- **Body**: Proxima Nova → system sans-serif
- **Mono**: Montserrat → IBM Plex Mono → system monospace

---

## 3. Colour Palette

### Brand plum

| Token         | Hex       | Usage                          |
| ------------- | --------- | ------------------------------ |
| `plumDeep`    | `#775262` | Primary accent, active borders |
| `plumDark`    | `#5B3B4A` | Heading text, strong accents   |
| `plumDarker`  | `#3F212E` | Darkest text, header text      |
| `plumLight`   | `#977C89` | Secondary accents, muted icons |
| `plumSoft`    | `#AE919D` | Borders, shimmer, decorative   |
| `plumMidDark` | `#866877` | Labels, subdued text           |

### Warm surfaces

| Token          | Hex       |
| -------------- | --------- |
| `surfaceWarm1` | `#FFFDFA` |
| `surfaceWarm2` | `#FCF8F2` |
| `surfaceWarm3` | `#FAF5EE` |

### Champagne accents

| Token           | Hex       |
| --------------- | --------- |
| `champagne`     | `#CEA378` |
| `champagneDark` | `#B8845A` |

### Text semantic

| Token           | Value                 | Contrast (on warm surface) |
| --------------- | --------------------- | -------------------------- |
| `textPrimary`   | `#2E192B`             | ≥ 12:1                     |
| `textSecondary` | `rgba(46,25,43,0.82)` | ≥ 7:1                      |
| `textMuted`     | `rgba(46,25,43,0.55)` | ≥ 4.5:1 (decorative only)  |
| `textHeading`   | `#3F212E`             | ≥ 11:1                     |
| `textLabel`     | `#866877`             | ≥ 4.5:1                    |
| `textBody`      | `#5B3B4A`             | ≥ 7:1                      |

---

## 4. Spacing Scale (4px grid)

| Token | Value   | px  |
| ----- | ------- | --- |
| xs    | 0.25rem | 4   |
| sm    | 0.5rem  | 8   |
| md    | 0.75rem | 12  |
| lg    | 1rem    | 16  |
| xl    | 1.25rem | 20  |
| 2xl   | 1.5rem  | 24  |
| 3xl   | 2rem    | 32  |
| 4xl   | 2.5rem  | 40  |
| 5xl   | 3rem    | 48  |

### Panel-specific spacing

| Context | Default | sm     | lg      |
| ------- | ------- | ------ | ------- |
| panelPx | 1rem    | 1.5rem | 2rem    |
| panelPy | 1.25rem | 1.5rem | 1.75rem |
| gap     | 0.75rem | 1rem   | 1.25rem |

---

## 5. Border Radii

| Token | Value   | px  | Usage           |
| ----- | ------- | --- | --------------- |
| sm    | 0.75rem | 12  | Buttons, inputs |
| md    | 1rem    | 16  | Cards           |
| lg    | 1.25rem | 20  | Card inner      |
| xl    | 1.4rem  | 22  | Stat cards      |
| 2xl   | 2rem    | 32  | Panel outer     |
| full  | 9999px  | —   | Pills, avatars  |

---

## 6. Shadows

| Token          | Value                                                                                                          |
| -------------- | -------------------------------------------------------------------------------------------------------------- |
| `card`         | `inset 0 1px 0 rgba(255,255,255,0.74), 0 4px 14px -10px rgba(63,33,46,0.12)`                                   |
| `cardHover`    | `inset 0 1px 0 rgba(255,255,255,0.80), 0 8px 20px -8px rgba(63,33,46,0.18)`                                    |
| `cardActive`   | `inset 0 1px 0 rgba(255,255,255,0.60), 0 2px 8px -4px rgba(119,82,98,0.22)`                                    |
| `panel`        | `0 4px 24px -8px rgba(63,33,46,0.10), 0 1px 4px -2px rgba(63,33,46,0.06), inset 0 1px 0 rgba(255,255,255,0.7)` |
| `avatar`       | `0 0 0 2px rgba(174,145,157,0.35), 0 0 0 1px rgba(119,82,98,0.15)`                                             |
| `avatarActive` | `0 0 0 3px rgba(119,82,98,0.45), 0 0 0 1px rgba(63,33,46,0.2), 0 4px 12px -4px rgba(119,82,98,0.20)`           |

---

## 7. Iconography

- Icon set: **Lucide React**
- Size tokens: `sm` (14px), `md` (16px), `lg` (20px)
- Default colour: `plumDeep` (#775262)
- Muted colour: `plumSoft` (#AE919D)
- Icons used: `LayoutGrid`, `Stethoscope`, `Users`, `Coins`, `Search`, `X`, `User`, `ChevronLeft`, `ChevronRight`

---

## 8. Component API

### `PricingHeaderPanel`

```typescript
interface PricingHeaderPanelProps {
    t: TFunction;
    totalCategories: number;
    totalProcedures: number;
    pricingDoctors: PricingDoctor[];
    selectedDoctorId: number | null;
    onSelectDoctor: (id: number | null) => void;
    searchQuery: string;
    onSearchChange: (query: string) => void;
    selectedCurrency: DisplayCurrency;
    onCurrencyChange: (currency: DisplayCurrency) => void;
    activeFilterCount: number;
    isSearchActive: boolean;
    usingFallbackCurrency: boolean;
    rateSourceLabel: string | null;
}
```

**Events:** `onSelectDoctor`, `onSearchChange`, `onCurrencyChange`

**State management:** All state is lifted to the parent (`UnifiedPriceList`). The header panel is a controlled component.

### `DoctorSelectionCards`

```typescript
interface DoctorSelectionCardsProps {
    doctors: PricingDoctor[];
    selectedId: number | null;
    onSelect: (id: number | null) => void;
    t: TFunction;
}
```

**Keyboard navigation:** Arrow keys cycle through doctors. Home/End jump to first/last. Enter/Space select.

### `FilterInfoCard`

```typescript
interface FilterInfoCardProps {
    icon: React.ReactNode;
    label: string;
    value: string | number;
    detail?: string;
    isActive?: boolean;
    isInteractive?: boolean;
    onClick?: () => void;
}
```

---

## 9. UI States

### Loading

- The pricing page wraps `UnifiedPriceList` in a `<Suspense>` boundary with a skeleton loader
- `useSuspenseQuery` blocks rendering until data is available
- No partial loading states within the header panel itself

### Empty

- If `totalCategories === 0` and no search is active: empty state message shown below the header
- If `totalCategories === 0` and search is active: "no results" illustration with clear-filters button
- Doctor list shows only "All Doctors" card if `pricingDoctors.length === 0`

### Error

- React Query error boundary defined in the page wrapper
- Sentry captures and reports errors
- User sees a graceful error card with retry option

---

## 10. Responsive Behaviour

### Breakpoints (Tailwind)

| Breakpoint | Width  | Layout changes                                              |
| ---------- | ------ | ----------------------------------------------------------- |
| < 640px    | Mobile | Single column, stacked info cards, smaller avatars          |
| 640px      | sm     | 2-column info cards grid, medium avatars                    |
| 1024px     | lg     | 4-column info cards grid, large avatars, full panel padding |

### Panel padding

| Breakpoint | Horizontal | Vertical |
| ---------- | ---------- | -------- |
| Mobile     | 1rem       | 1.25rem  |
| sm         | 1.5rem     | 1.5rem   |
| lg         | 2rem       | 1.75rem  |

### Doctor selection strip

- Horizontal scroll with snap (`scroll-snap-type: x mandatory`)
- Scroll arrows appear at `> scrollThreshold` doctors (6 by default)
- On mobile: smaller 56px avatars, single-line names
- On desktop: 72px avatars with specialisation subtitle

---

## 11. Accessibility (WCAG AA)

### Contrast

- All text tokens meet WCAG AA minimum contrast ratios against warm surfaces
- `textPrimary` and `textHeading` exceed AAA (≥ 7:1)
- Active states use distinct background + border colour shift

### Keyboard

- All interactive elements are focusable
- Focus ring: 2px offset, `rgba(119,82,98,0.30)`
- Doctor strip supports ArrowLeft/Right/Home/End navigation
- Filter info cards support Enter/Space activation

### Screen reader

- Pricing header uses `role="region"` with `aria-label`
- Info cards use `role="group"` with accessible labels
- Doctor cards use `aria-pressed` for selection state
- Active filters announced via descriptive labels

### Motion

- Framer Motion animations respect `prefers-reduced-motion`
- All interactive transitions are ≤ 300ms

---

## 12. Glassmorphism Layer Model

Following `DESIGN.md` Layer 0–5 depth model:

| Element          | Layer | Backdrop             | Surface opacity |
| ---------------- | ----- | -------------------- | --------------- |
| Panel background | L2    | blur(12px) sat(160%) | 0.93–0.97       |
| Info cards       | L3    | —                    | 0.76–0.92       |
| Doctor cards     | L3    | —                    | 0.92            |
| Shimmer dividers | L1    | —                    | 0.3–0.5 opacity |
| Active overlays  | L4    | —                    | 0.08–0.12       |

---

## 13. File Inventory

| File                       | Purpose                                      |
| -------------------------- | -------------------------------------------- |
| `tokens.ts`                | TypeScript token constants (source of truth) |
| `tokens.json`              | JSON design tokens (tooling/Figma export)    |
| `tokens.css`               | CSS custom properties (alternative styling)  |
| `PricingHeaderPanel.tsx`   | Main header panel component                  |
| `DoctorSelectionCards.tsx` | Profile picture doctor selection strip       |
| `FilterInfoCard.tsx`       | Info card with active/interactive states     |
| `index.ts`                 | Barrel exports                               |
| `DESIGN_SYSTEM.md`         | This document                                |

---

## 14. Token Format Reference

Tokens are available in three formats:

1. **TypeScript** (`tokens.ts`): Import directly in components. Preferred for type safety.
2. **JSON** (`tokens.json`): Use for design tool sync, CI validation, or Figma plugins.
3. **CSS Custom Properties** (`tokens.css`): Apply via `[data-pricing-header]` attribute or `:root` scope.

---

_Authority: DESIGN.md Canonical Token Registry · Version 1.0.0_
