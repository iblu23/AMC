# Pricing Header — Test Plan & Acceptance Criteria

---

## 1. Acceptance Criteria (Must Pass)

### AC-1: Header title

- [ ] The pricing header contains the title **"Transparent Treatment Pricing"** in premium display typography
- [ ] An eyebrow badge reading "PRICING" appears above the title
- [ ] Title uses `clamp(1.5rem, 3vw, 2.25rem)` responsive sizing

### AC-2: Info cards

- [ ] Four info cards are visible: Categories, Procedures, Physicians, Currency
- [ ] Each card shows an icon, uppercase label, dynamic value, and detail text
- [ ] Category and Procedure cards show counts derived from filtered data
- [ ] Physicians card shows the count of available doctors
- [ ] Currency card shows the selected currency code

### AC-3: Search bar

- [ ] A clearly visible search bar is present in the header
- [ ] Typing filters the procedure list in real time (debounced)
- [ ] The search bar has a clear button (×) when text is entered
- [ ] Search results appear below the header with highlighted matches

### AC-4: Currency display

- [ ] A currency selector is present alongside the search bar
- [ ] Selecting a currency updates all displayed prices
- [ ] Currency preference persists via localStorage
- [ ] Fallback currency indicator appears when exchange rate source is unavailable

### AC-5: Doctor selection (profile pictures)

- [ ] Doctors are displayed as profile picture cards (not a dropdown)
- [ ] An "All Physicians" card is present as the first option
- [ ] Selecting a doctor filters the procedure list to show that doctor's prices
- [ ] The selected doctor has a distinct active ring/border state
- [ ] No dropdown, select element, or "Expand List" button is present

### AC-6: Removed elements

- [ ] The old `DoctorFilterDropdown` component is not rendered
- [ ] The "Expand List" / "Collapse List" button is not rendered
- [ ] The old `SummaryStatCard` inline component is not rendered

### AC-7: Design tokens unified

- [ ] All colours, typography, spacing, radii, and shadows in the header reference `tokens.ts`
- [ ] No magic numbers or ad-hoc style values in the header components
- [ ] Tokens are available in TypeScript, JSON, and CSS formats

---

## 2. Visual / UI Tests

### V-1: Responsive layout

| Viewport   | Expected                                                        |
| ---------- | --------------------------------------------------------------- |
| < 640px    | Single-column info cards, stacked search/currency, 56px avatars |
| 640–1023px | 2-column info cards, side-by-side search/currency, 64px avatars |
| ≥ 1024px   | 4-column info cards, full padding, 72px avatars                 |

### V-2: Glassmorphism fidelity

- [ ] Panel has subtle gradient background with glass blur
- [ ] Shimmer divider lines are visible between sections
- [ ] Cards have inner inset shadow at top edge

### V-3: Interaction states

- [ ] Doctor cards scale and shadow-shift on hover
- [ ] Doctor cards compress on active/click
- [ ] Info cards show plum-tinted active background when their filter is active
- [ ] Focus rings are visible on keyboard navigation (2px offset, plum-tinted)

---

## 3. Accessibility Tests

### A-1: Keyboard navigation

- [ ] All interactive elements reachable via Tab
- [ ] Doctor strip supports ArrowLeft/Right, Home/End keyboard navigation
- [ ] Enter/Space activates doctor selection and interactive info cards
- [ ] Focus trap does not occur within the header

### A-2: Screen reader

- [ ] Pricing header has `role="region"` with `aria-label="Pricing controls"`
- [ ] Info cards have `role="group"` with descriptive `aria-label`
- [ ] Doctor cards have `aria-pressed` for toggle state
- [ ] Active filter pills are announced with descriptive text

### A-3: Contrast

- [ ] All visible text meets WCAG AA contrast ratio (≥ 4.5:1 for normal text, ≥ 3:1 for large)
- [ ] Heading text (`textHeading`, `textPrimary`) exceeds AAA (≥ 7:1)
- [ ] Active/selected states have sufficient colour distinction

### A-4: Reduced motion

- [ ] With `prefers-reduced-motion: reduce`, no layout-shifting animations run
- [ ] Hover/focus transitions gracefully degrade to instant state changes

---

## 4. Functional Tests

### F-1: Doctor filter integration

- [ ] Selecting a doctor calls `onSelectDoctor(doctorId)`
- [ ] Procedure list re-renders showing only that doctor's prices
- [ ] Selecting "All Physicians" calls `onSelectDoctor(null)` and shows all prices
- [ ] Doctor selection persists across search query changes

### F-2: Search integration

- [ ] Search input calls `onSearchChange(query)` with debounced value
- [ ] Empty search restores full category list view
- [ ] Search + doctor filter compose correctly (intersection)
- [ ] Clear button resets search to empty string

### F-3: Currency integration

- [ ] Currency selector calls `onCurrencyChange(currency)`
- [ ] All price values update to reflect new currency
- [ ] PLN prices remain unchanged; non-PLN use exchange rate conversion
- [ ] Fallback warning appears when API rate source fails

### F-4: Active filter pills

- [ ] Pills appear when search or doctor filter is active
- [ ] "Clear all" button resets all filters
- [ ] Filter count badge on eyebrow updates correctly

---

## 5. Unit Test Cases (Vitest + React Testing Library)

### `DoctorSelectionCards.test.tsx`

```
describe('DoctorSelectionCards')
  ✓ renders "All Physicians" as first card
  ✓ renders one card per doctor with avatar image
  ✓ calls onSelect(doctorId) when doctor card is clicked
  ✓ calls onSelect(null) when "All Physicians" is clicked
  ✓ shows active ring on selected doctor
  ✓ keyboard ArrowRight moves focus to next doctor
  ✓ keyboard ArrowLeft moves focus to previous doctor
  ✓ keyboard Home moves focus to first card
  ✓ keyboard End moves focus to last card
```

### `FilterInfoCard.test.tsx`

```
describe('FilterInfoCard')
  ✓ renders icon, label, value, and detail
  ✓ interactive variant renders as button with role="group"
  ✓ calls onClick when interactive card is clicked
  ✓ shows active styling when isActive is true
  ✓ non-interactive variant renders as div (no click handler)
  ✓ sets aria-pressed when isActive
```

### `PricingHeaderPanel.test.tsx`

```
describe('PricingHeaderPanel')
  ✓ renders "Transparent Treatment Pricing" title
  ✓ renders 4 info cards (categories, procedures, physicians, currency)
  ✓ renders search bar
  ✓ renders currency selector
  ✓ renders DoctorSelectionCards with provided doctors
  ✓ shows active filter pills when filters are active
  ✓ "Clear all" button resets filters
  ✓ does NOT render a dropdown or "Expand List" button
```

---

## 6. Integration Tests

```
describe('UnifiedPriceList integration')
  ✓ PricingHeaderPanel receives correct totalCategories/totalProcedures
  ✓ selecting a doctor updates the procedure list below
  ✓ typing in search bar filters procedures shown
  ✓ changing currency updates all rendered prices
  ✓ no "Expand all" / "Collapse all" button is present
```

---

## 7. Performance Budget

| Metric        | Target   | Measurement                           |
| ------------- | -------- | ------------------------------------- |
| LCP           | < 1.8s   | Lighthouse on pricing page            |
| CLS           | < 0.1    | No layout shift from doctor images    |
| INP           | < 200ms  | Doctor selection interaction latency  |
| Bundle impact | < 8KB gz | New pricing module total gzipped size |

---

## 8. Step-by-Step Implementation Plan

1. **Token foundation** — Create `tokens.ts`, `tokens.json`, `tokens.css` ✅
2. **FilterInfoCard** — Standalone card component with active/interactive states ✅
3. **DoctorSelectionCards** — Profile picture strip with keyboard nav ✅
4. **PricingHeaderPanel** — Compose title + cards + search + currency + doctors ✅
5. **Integration** — Replace old controls in `UnifiedPriceList.tsx` ✅
6. **Cleanup** — Remove `DoctorFilterDropdown`, `SummaryStatCard`, old panel JSX ✅
7. **Validation** — TypeScript, ESLint, build ✅ (typecheck + lint pass)
8. **Unit tests** — Write tests for each new component (pending)
9. **Visual QA** — Cross-browser responsive testing at all breakpoints
10. **Accessibility audit** — axe-core or Lighthouse accessibility score check
11. **Performance check** — Lighthouse score on pricing page
12. **Design system deliverable** — `DESIGN_SYSTEM.md`, token files ✅

---

_Version 1.0.0 · Authority: DESIGN.md_
