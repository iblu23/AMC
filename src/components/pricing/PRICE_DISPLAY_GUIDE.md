# Price Display & Contextual Clarity — Design Spec

> **Scope**
> Governs every surface where a service price appears in the AMC
> patient-facing pricing UI: `PriceOverview` (Card View),
> `ListView` (analytical table), and any future derivative.
> Backed by the production components in
> `src/components/pricing/`.

---

## 1. Goals

1. **Eliminate ambiguity** around the "od" (from) pricing model by
   always pairing it with explanatory microcopy *in-situ*.
2. **Establish hierarchy** so the price is unambiguously the focal
   point — always out-scales and out-weights the doctor name.
3. **Standardise** the price lockup so every listing aligns on a
   single grid and scans identically.
4. **Differentiate service tiers** through a closed set of scope
   badges that maps to predictable conversion patterns.

---

## 2. The Canonical Lockup (`PriceTag`)

Every price is rendered through `src/components/pricing/PriceTag.tsx`,
which is the **only** component allowed to draw a price in the
patient-facing UI. Raw price spans in new code are banned — they
drift from the design system and break columnar alignment.

```
┌──────────────────────────────────────────┐
│  ✦ NAJCZĘŚCIEJ WYBIERANY      (optional) │  ← scope badge row
│                                          │
│             OD                           │  ← eyebrow (10 px 700)
│   od  18 000 zł  ⓘ                       │  ← amount lockup
│                                          │
│   Cena zależy od zakresu zabiegu         │  ← optional microcopy
└──────────────────────────────────────────┘
```

### 2.1 Structural slots

| Slot        | Purpose                                    | Required |
|-------------|--------------------------------------------|----------|
| `badges`    | `ScopeBadge[]` — service-tier tags         | optional |
| `eyebrow`   | "OD" / "FROM" small-cap label              | optional |
| `from`      | Renders styled "od" inline prefix          | default `true` when eyebrow present |
| `amount`    | Numeric + currency only. **Never "od X zł".** | required |
| `info`      | `InfoTooltip` → microcopy hint             | auto (suppressible) |
| `microcopy` | Single-line whisper below the amount       | optional |
| `children`  | CTA slot (e.g. "Compare prices" button)    | optional |

### 2.2 Size presets

Defined in `priceTypography.ts` → `priceLockupFontSize(size)`. Use
the smallest preset that still feels dominant over neighbouring
elements.

| Preset | Amount size                       | Use case                          |
|--------|-----------------------------------|-----------------------------------|
| `sm`   | `clamp(0.95rem, 1.5vw, 1.08rem)`  | **List View** rows                |
| `md`   | `clamp(1.25rem, 2.4vw, 1.75rem)`  | Default (adhoc surfaces)          |
| `lg`   | `clamp(1.55rem, 3vw, 2.1rem)`     | **Card View** (`PriceOverview`)   |

### 2.3 Typography contract

| Element  | Family | Weight | Size              | Letter-spacing | Colour              |
|----------|--------|--------|-------------------|----------------|---------------------|
| Amount   | Montserrat (mono) | 900 | preset            | -0.01em        | `#3F212E` (plumDarker) |
| Eyebrow  | Josefin Sans | 700 | 10 px             | 0.22em         | `#866877` (textLabel) |
| "od" prefix | Josefin Sans | 700 | 11.5 px           | 0.12em         | `#866877` (textLabel) |
| Microcopy | Josefin Sans | 400 | 11.5 px           | 0.005em        | `rgba(46,25,43,0.55)` (textMuted) |

All amounts set `font-variant-numeric: tabular-nums` + `font-feature-settings: "tnum" 1`. This is load-bearing for columnar alignment in the List view.

### 2.4 Hierarchy invariants (verified by code review)

| Pair                         | Rule                                        |
|------------------------------|---------------------------------------------|
| Amount vs. Doctor name       | amount font-size ≥ **1.65×** doctor name AND amount weight (900) > doctor weight (600) |
| Amount vs. Eyebrow           | amount font-size ≥ **2×** eyebrow          |
| Amount vs. Microcopy         | amount weight (900) > microcopy weight (400); amount size ≥ **2×** microcopy size |
| Scope badge vs. Amount       | badge font ≤ 11 px; amount is always visually dominant |

### 2.5 Columnar alignment

When rendered inside the `ListView` table the amount column has a
fixed width of **11.5rem** and is right-aligned. The combination
of tabular-nums + fixed width + right alignment delivers the "eye-
scan" affordance: digit columns align pixel-perfect down the column
so users can visually diff prices without reading each row.

---

## 3. Microcopy: the "Cena zależy od zakresu zabiegu" hint

Every `PriceTag` renders an inline `ⓘ` trigger (`InfoTooltip`) next
to the amount. Default copy (Polish):

> **Cena zależy od zakresu zabiegu**
> *"Price depends on the scope of the procedure."*

### 3.1 Interaction model (`InfoTooltip`)

| Input           | Behaviour                                    |
|-----------------|----------------------------------------------|
| Mouse hover     | Open on enter, close on leave                |
| Keyboard focus  | Open on focus, close on blur                 |
| Touch tap       | Toggle; tap outside closes                   |
| `Escape` key    | Closes an open tooltip                       |
| `aria-describedby` | Auto-linked to the tooltip body when open |
| Disabled mode   | Icon stays visible but inert                 |

The tooltip body is `role="tooltip"` with `id` linked via
`aria-describedby`, which means assistive tech announces the hint
automatically when the trigger is focused. The trigger is a real
`<button type="button">` — no divs-pretending-to-be-buttons.

### 3.2 Suppression

`PriceTag` accepts `tooltipCopy={null}` for contexts where the hint
is redundant — notably the List-view price cell, because the same
tooltip is already mounted **once** in the column header so it is
not repeated per row.

### 3.3 i18n keys

| Key                          | PL default                               | Notes                          |
|------------------------------|------------------------------------------|--------------------------------|
| `pricing.fromPrefix`         | `od`                                     | Inline small-cap prefix        |
| `pricing.priceScopeHint`     | `Cena zależy od zakresu zabiegu`         | Tooltip body                   |
| `pricing.priceScopeHintAria` | `Więcej o sposobie wyceny`               | Trigger `aria-label`           |

---

## 4. Scope Badges (`ScopeBadge`)

Closed set of three product-sanctioned variants plus a `custom`
escape hatch. Each variant has a distinct colour tier so users can
learn them at a glance.

| Variant         | Label (PL)              | Colour tier | Icon       | i18n key                       |
|-----------------|-------------------------|-------------|------------|--------------------------------|
| `popular`       | **Najczęściej wybierany** | Champagne / gold | Sparkles  | `pricing.scopeBadge.popular` |
| `full-scope`    | **Pełny zakres**          | Deep plum   | Gem        | `pricing.scopeBadge.fullScope` |
| `minimum-scope` | **Minimalny zakres**      | Soft neutral | Minimize   | `pricing.scopeBadge.minimumScope` |

### 4.1 Visual specs

| Variant         | Background                                                      | Border                           | Text colour |
|-----------------|-----------------------------------------------------------------|----------------------------------|-------------|
| `popular`       | `linear-gradient(135deg, rgba(206,163,120,0.22), rgba(184,132,90,0.22))` | `rgba(184,132,90,0.45)`           | `#7a4f2a`   |
| `full-scope`    | `linear-gradient(135deg, rgba(119,82,98,0.18), rgba(91,59,74,0.22))`    | `rgba(119,82,98,0.42)`            | `#3F212E`   |
| `minimum-scope` | `linear-gradient(135deg, rgba(240,232,223,0.92), rgba(232,222,210,0.92))` | `rgba(174,145,157,0.35)`         | `#5B3B4A`   |

Typography: 10 px 700 uppercase, tracking 0.14em, Josefin Sans.
Padding: `px-2 py-0.5` (sm) · `px-2.5 py-1` (md).

### 4.2 Placement rules

1. **Card View**: badge row sits **above** the eyebrow inside
   `PriceOverview`, right-aligned.
2. **List View**: badge renders **inline next to the procedure
   name**, separated by a 6 px gap — keeps the price column
   numerically pure for scanning.
3. **Never more than one primary tier badge** per row; stacking
   conflicting tiers ("Full scope" + "Minimum scope") is forbidden.
4. `custom` variants are additive and can sit after a primary.

### 4.3 Derivation — `priceScopeHeuristics.ts`

Until editorial tags ship on the `procedures` table, badges are
derived from the data we already have:

```
popularityScore = 10 × doctorPrices.length
                + duplicateCount
                + min(curatedRanking, 25)

spreadRatio     = (priceRangeMax − priceRangeMin) / priceRangeMin
```

Decision tree (priorities top-down):

1. `popularityScore ≥ 35` → **popular**
2. `spreadRatio ≥ 0.6` **or** `doctorPrices.length ≥ 3` → **full-scope**
3. `0 < spreadRatio ≤ 0.15` → **minimum-scope**
4. otherwise → no badge

The thresholds live at the top of `priceScopeHeuristics.ts` so
product can iterate without touching component code.

### 4.4 Explicit overrides

`resolveScopeBadge(row, explicitOverride)` takes an explicit
variant (or `null` to suppress) which **always** wins over the
heuristic. When `procedures.scope_badge` ships on the backend this
is the one-line integration point.

`ListView.scopeBadgeOverrides` (`Record<procedureId, variant | null>`)
lets upstream render logic pin badges per surface without
recomputing.

---

## 5. Surface-Specific Guidance

### 5.1 Card View (`PriceOverview`)

```
┌──────────────────────────────────┐
│             ✦ NAJCZĘŚCIEJ …      │
│                         OD       │
│                od 18 000 zł  ⓘ   │
│                                  │
│  ┌────────────────────────────┐  │
│  │    Compare prices      ▾   │  │ ← CTA
│  └────────────────────────────┘  │
└──────────────────────────────────┘
```

- Preset: `lg`.
- Align: `end` (right-aligned).
- Microcopy: generally omitted (tooltip carries the detail).
- CTA slot: "Compare prices" / "View details" / "Hide details".

### 5.2 List View (`ListView`)

```
┌─────────────────────────────────┬───────┬───────────────────┐
│ Procedure                       │ Doct. │  ODⓘ              │
├─────────────────────────────────┼───────┼───────────────────┤
│ Powiększanie piersi  ✦ POPULAR  │ 3     │  od 18 000 zł     │
│ Piersi · Powiększanie           │       │                   │
├─────────────────────────────────┼───────┼───────────────────┤
│ Lifting twarzy                  │ 2     │  od 22 000 zł     │
│ Twarz · Lifting                 │       │                   │
└─────────────────────────────────┴───────┴───────────────────┘
```

- Preset: `sm`.
- Price column width: **fixed 11.5rem**, right-aligned.
- `tooltipCopy={null}` per row; the header cell mounts **one**
  `InfoTooltip` that covers the whole column.
- Scope badge sits next to the procedure name — keeps the price
  column numerically pure.

### 5.3 Forbidden patterns

| Anti-pattern                                             | Why                                      |
|----------------------------------------------------------|------------------------------------------|
| Writing "od 15 000 zł" directly as flat text             | Breaks typography contract               |
| Showing the amount in the same weight as the doctor name | Destroys hierarchy                       |
| Two primary-tier badges on one row                       | Confuses "popular" vs "full" vs "min"    |
| Rendering the microcopy tooltip **and** a label of the same text under the amount | Redundancy → noise                       |
| Non-mono price font                                      | Digits drift across rows                 |

---

## 6. Accessibility Contract

- `PriceTag` emits `data-testid="price-tag"` + sub-selectors
  (`price-tag-eyebrow`, `price-tag-amount`, `price-tag-microcopy`)
  for automated a11y / visual-diff harnesses.
- The info trigger is a real `<button>` with `aria-label`, and its
  tooltip is `role="tooltip"` wired via `aria-describedby`.
- Scope badges use `role="note"` so they are announced but not
  treated as interactive landmarks.
- The ListView price-column header's tooltip is keyboard-reachable
  *once per column* — it's the cheapest path to the microcopy for
  users who land in the middle of the table.

---

## 7. Developer Quick-Start

```tsx
import {
  PriceTag,
  ScopeBadge,
  InfoTooltip,
  deriveScopeBadge,
} from '@/components/pricing';

// Card-view-style lockup
<PriceTag
  amount="18 000 zł"
  eyebrow={t('unifiedPricing.from', 'Od')}
  from
  size="lg"
  align="end"
  badges={[{ variant: 'popular' }]}
  t={t}
/>

// List-view cell (compact, tooltip-less)
<PriceTag
  amount={row.displayPrice}
  from
  size="sm"
  align="end"
  tooltipCopy={null}
  t={t}
/>

// Imperative override
const variant = deriveScopeBadge(row).variant;
```

---

## 8. Change Log Hooks

This document is the design-time contract. When you change any of:

* `priceLockupFontSize()` values,
* `priceLockupColor` tokens,
* `SIZE_STYLES` or `THEMES` in `ScopeBadge.tsx`,
* heuristic thresholds in `priceScopeHeuristics.ts`,

**update the tables above in the same PR**. The grep-friendly
headings are intentional: reviewers can diff behaviour and
documentation side by side.
