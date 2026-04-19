# Category Navigation — UX Logic

> **Scope**
> This document specifies the interaction model, state machine and
> content rules for the **Unified Price List category navigation**.
> It governs `src/components/pricing/CategoryList.tsx`,
> `CategoryCardHeader.tsx`, `categoryMetadata.ts` and
> `categoryGrouping.ts`.

---

## 1. Strategic UX Goals (from the product brief)

| # | Goal                        | Implementation summary                                                                                                                                                        |
|---|-----------------------------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| 1 | Cognitive contextualization | Every category renders a **descriptive subtitle** ("Piersi → Powiększanie, lifting, redukcja") resolved via a **4-step fallback chain** (curated → DB → synthesized → null). |
| 2 | Frictionless architecture   | **Auto-expand the primary subcategory** on first open + **flatten** categories with a single (or curated "flat") subcategory bucket.                                          |
| 3 | Visual IA                   | New typographic hierarchy: **Title (focal)**, Subtitle (supporting), demoted count/status in uppercase 10 px muted text; the duplicate pill badge is removed.                |
| 4 | Affordance & feedback       | Hover wash on the header, chevron colour lift, focus-visible ring, chevron rotation on expand, indicator-dot scale/colour state.                                              |

---

## 2. Component Architecture

```
UnifiedPriceList
└── CategoryList                    ← orchestrator
    └── LazyCategoryCard (internal) ← lazy mount + state machine
        ├── CategoryCardHeader       ← self-describing header
        └── FlatProcedureList | NestedSubcategoryList
             └── renderProcedureRow  ← injected from UnifiedPriceList
```

Key design choices:

* **`CategoryList` owns list-level concerns only** (lazy mount, entry
  animation, state-machine wiring per card).
* **`renderProcedureRow` is a render prop** so that `ProcedureRow`, which
  depends on many context values (`pricingDoctors`, `selectedCurrency`,
  `animConfig`, …), stays owned by `UnifiedPriceList`.
* **Subtitles are resolved inside the card**, not at the data layer, so
  caller-provided metadata / DB descriptions / synthesized fallbacks can
  be swapped without re-plumbing data.

---

## 3. Metadata Schema

Defined in `categoryMetadata.ts`.

```ts
interface CategoryMetadataEntry {
  subtitle?: string;
  keywords?: readonly string[];
  preferFlatHierarchy?: boolean;
}

type CategoryMetadataMap = Readonly<Record<string, CategoryMetadataEntry>>;
```

Key = `getProcedureCategoryMatchKey(categoryDisplayName)` — i.e. the same
normalization that drives icon lookup (NFKD-folded, diacritic-stripped,
lowercased, whitespace-collapsed). This guarantees stable matches across
the DB → API → i18n path, even when diacritics drift (e.g. `ciało` ↔
`cialo`).

### Resolution pipeline

```
resolveCategorySubtitle(category, { dbDescription, subcategoryLabels, metadata })
│
├─ (1) curated override from CATEGORY_METADATA[matchKey]     ← editorial voice
├─ (2) admin-configured procedure_categories.description       ← runtime-editable
├─ (3) synthesized subcategory list ("Sub1, sub2, sub3")       ← zero-content fallback
└─ (4) null                                                     ← graceful empty state
```

### Scalability rules

* Subtitles **must be ≤ 96 chars**; the resolver soft-truncates longer DB
  copy with an ellipsis to preserve scannability.
* Synthesized fallback **caps at 4 subcategory labels** (configurable via
  `maxSubcategoryHints`). Remaining labels are indicated by an ellipsis.
* `preferFlatHierarchy: true` forces the card to render all procedures
  in a single bucket regardless of subcategory count — useful for
  "Konsultacje" and the `Inne` / fallback bucket where an accordion
  would add friction without information gain.

### Adding a new curated entry

1. Open `src/components/pricing/categoryMetadata.ts`.
2. Add an entry keyed by the normalized name (diacritic-free, lowercase):

   ```ts
   'chirurgia plastyczna': {
     subtitle: 'Precyzyjne zabiegi modelujące sylwetkę i rysy twarzy',
     keywords: ['plastyka', 'sylwetka'],
   }
   ```
3. No code change required elsewhere — the resolver picks it up.

### Runtime overrides

Admin-authored `procedure_categories.description` values automatically
become the Level-2 fallback. Teams can iterate on copy without a deploy.

---

## 4. State Machine

### 4.1 Per-card expansion (vertical state)

```
           ┌──────────┐  click header
           │  Closed  │ ─────────────┐
           └──────────┘              ▼
                 ▲             ┌──────────────┐
  click header  │              │ ExpandedAuto │  (first open, no persisted state)
  (while open) │              └──────────────┘
                │                    │
                │                    │ click any subcategory chevron
                │                    ▼
                │              ┌──────────────┐
                │              │ ExpandedUser │  (respects persisted keys)
                │              └──────────────┘
                │                    │
                │                    │ click "Expand all subsections"
                │                    ▼
                │              ┌──────────────┐
                └──────────────│ ExpandedAll  │
                               └──────────────┘
```

Additional transitions:

* **Parent-driven sync** — when `allExpanded` changes and the user hasn't
  interacted (`userToggled === false`), the card mirrors the parent
  signal. Once the user clicks anything, the card becomes authoritative.
* **Auto-seed of primary subcategory** — on the transition
  `Closed → Expanded*`, if:
    1. the hierarchy is not flat (`shouldPreferFlatHierarchy` = false),
    2. there are ≥ 2 subcategory groups,
    3. no persisted expansion exists (`expandedSubcategoryKeys.length === 0`),
  we seed `[primaryKey]` where `primary = first non-fallback group`.
  This collapses the "tap category → tap subcategory → see procedures"
  flow into a single click without forfeiting grouping metadata.
* The auto-seed guard `autoSeededRef` resets when the card collapses so
  re-opening a deliberately-emptied card doesn't feel sticky.

### 4.2 Persistence

Per-card subcategory expansion persists to `sessionStorage` via
`usePersistedExpandedKeys(storageKey, subcategoryKeys, { defaultExpanded: 'none' })`.
Key format: `amc-pricelist-subsections:v2:<categoryDisplayName>`.

The category-level `expanded` boolean intentionally **does not persist**
— we want each session to enter the price list in a clean, focused
state where only the category the user engaged with is open.

---

## 5. Typographic Hierarchy

| Slot          | Token                                | Treatment                               |
|---------------|--------------------------------------|-----------------------------------------|
| Title         | `clamp(1.05rem, 2.4vw, 1.5rem)` 700 Josefin Sans, color `#3F212E` | Focal point, generous line-height 1.1 |
| Subtitle      | `clamp(0.8125rem, 1.3vw, 0.9375rem)` 400 Josefin Sans, color `textSecondary` | Reads as descriptive caption beneath the title |
| Counts        | 10 px 600 uppercase, tracking 0.12em, color `textMuted`, monospaced numerals | **Demoted** — no more dual badges; single muted row |
| Chevron       | 16 → 20 px, colour `plumSoft` (idle) / `plumDeep` (expanded) | 280 ms rotate on toggle                |
| Indicator dot | 8 → 10 px, colour lift on expansion, softened glow ring | Provides persistent "open/closed" cue  |

The large `"{count}"` pill that previously sat to the right of the
header has been **removed** — the number now appears only once, in the
demoted meta row, to prevent the secondary/count data from visually
competing with the title.

---

## 6. Affordance & Feedback Specification

| Event                 | Visual response                                                                                                                                 |
|-----------------------|-------------------------------------------------------------------------------------------------------------------------------------------------|
| Pointer hover (card)  | Outer glow band fades in (500 ms), header background lifts to `rgba(174,145,157,0.06)`, icon translates `-2 px` vertically.                    |
| Pointer hover (header)| Colour shift only — no layout jitter. Chevron is unchanged until activation.                                                                    |
| Focus-visible         | 2 px plum ring at 30 % alpha around the header button. Chevron colour matches the expanded state to reinforce keyboard parity with mouse hover. |
| Activation (click)    | Chevron rotates 0° → 90° over 280 ms; indicator dot grows 8 → 10 px and gains a warm plum glow; header gains a 1 px bottom divider.            |
| Expansion/collapse    | Body uses `AnimatePresence` height-morph (350 ms, custom cubic-bezier) with `contain: content` to isolate paint/layout work.                   |
| Reduced motion        | `framer-motion` respects `prefers-reduced-motion`; transforms collapse to near-instant via the shared `animConfig`.                             |

---

## 7. Click-Depth Analysis

Before the refactor:

```
Hit list  → Tap category  → Tap subcategory  → See procedures       (3 actions)
```

After:

```
Hit list  → Tap category                         → See primary subcategory's procedures (2 actions, auto-seeded)
Hit list  → Tap category  → Tap other subcategory → See those procedures                (3 actions, by choice)
```

* Categories marked `preferFlatHierarchy: true` (or those with 1
  subcategory) collapse to **2 actions** regardless — `Tap category →
  See procedures`.
* The "Expand all subsections" shortcut is preserved for power users who
  want to scan the entire category at once.

---

## 8. Accessibility Contract

* `button[aria-expanded]` on the header; `aria-expanded` flips with
  state so screen readers announce "Piersi, Powiększanie lifting
  redukcja, 12 procedures, collapsed/expanded".
* Subcategory toggles retain `aria-expanded` + a localized
  `aria-label` that mentions whether it will expand or collapse.
* Indicator dot and decorative line are `aria-hidden` — they are
  purely visual.
* Keyboard parity: `Tab` lands on the category header, `Enter` /
  `Space` toggles (native `<button>` behaviour). Subsequent `Tab`s land
  on the per-subcategory toggles in DOM order.
* Reduced motion: all height/transform animations fall back to the
  motion config defined in `usePricelistAnimations`.

---

## 9. Testing Checklist

| Case                                                       | Expected outcome                                                                   |
|------------------------------------------------------------|------------------------------------------------------------------------------------|
| Category with curated metadata                             | Subtitle = curated string                                                          |
| Category with no metadata, DB description present          | Subtitle = DB description (truncated @ 96 chars)                                   |
| Category with no metadata, no DB description               | Subtitle = synthesized list of ≤ 4 real subcategory labels                         |
| Category with nothing to synthesize                        | Subtitle slot is omitted (no empty line, no punctuation glitch)                   |
| Category with single subcategory                           | Flat renderer — no subcategory accordion                                            |
| Category with `preferFlatHierarchy: true`                  | Flat renderer regardless of subcategory count                                      |
| First open of a non-flat category                          | Primary (first non-fallback) subcategory auto-opens                                |
| User collapses auto-seeded subcategory, reopens category   | Respects empty persisted state — no re-seed                                        |
| User selects a different subcategory                       | Persisted; auto-seed does not overwrite on next open                               |
| Parent "expand all" toolbar signal                          | Card mirrors signal until the user manually toggles the header                    |
| Keyboard activation via Space/Enter                         | State transitions identically to click                                             |
| `prefers-reduced-motion`                                    | Motion durations collapse per `animConfig`                                         |

---

## 10. Extension Points

* **Filter-driven subtitles** — `CATEGORY_METADATA` can be moved to the
  admin API without refactoring callers; `resolveCategorySubtitle`
  already accepts `metadata` as an argument.
* **Per-locale metadata** — currently Polish-primary; to add EN,
  introduce `CATEGORY_METADATA_BY_LOCALE: Record<string, CategoryMetadataMap>`
  and resolve with `metadata = byLocale[activeLocale] ?? CATEGORY_METADATA`.
* **Mega-menu variant** — the state machine already distinguishes
  `ExpandedAuto` / `ExpandedUser` / `ExpandedAll`; a future mega-menu
  skin can subscribe to the same store without reopening the expansion
  contract.
