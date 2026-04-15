# Procedure Manager Glass Modal — UI specification

This document describes the visual system for `ProcedureManagerGlassModal` and `procedure-manager-modal.css`. Values align with `DESIGN.md` (AMC canonical registry).

## Color palette

| Token (CSS variable) | Light | Dark (`.dark .pm-modal`) |
| -------------------- | ----- | ------------------------- |
| Text primary | `#2E192B` | warm off-white `#F3E5D1` |
| Text muted | `rgba(46,25,43,0.62)` | `rgba(243,229,209,0.72)` |
| Plum deep | `#775262` | same |
| Plum dark | `#5B3B4A` | same |
| Champagne accent | `#CEA378` | same |
| Border glass | `rgba(206,163,120,0.22)` | `rgba(119,82,98,0.30)` |
| Backdrop overlay | `rgba(18,9,16,0.58)` + blur | solid `rgba(18,9,16,0.92)` when blur unsupported |

## Typography

- **Modal title**: serif stack `var(--font-heading)`, clamp ~1.25–1.5rem, semibold, line-height 1.2, max width **68ch** for reading comfort.
- **Labels**: 0.8125rem, semibold, slight positive letter-spacing.
- **Body / prose**: 0.9375rem, line-height ~1.65, max width **68ch** in preview column.
- **Uppercase micro-labels** (aside section): 0.75rem, tracking 0.12em, muted color.

## Spacing

- Base unit: **4px**; outer padding scales `16 → 20 → 24px` (mobile → tablet → desktop).
- Section gaps: **16–20px**; dense lists **12px**.

## Radii

- Shell (outer card): **2rem** (`--pm-radius-shell`).
- Panels / nested cards: **1.35rem** (`--pm-radius-panel`).
- Inputs / buttons: **0.875rem** (`--pm-radius-control`); pill buttons **9999px**.

## Elevation & glass

- Shell: gradient fill + **inset highlight** + soft outer shadow (`--pm-shadow-elevated`).
- Panels: lighter gradient, **inset** glass highlight (`--pm-shadow-soft`).
- **Backdrop-filter**: `blur(24px) saturate(1.45) brightness(1.01)` on shell when supported; **no reliance** on blur for text contrast (solid fallbacks in `@supports not`).

## Breakpoints (layout)

- **< 640px**: single column; metrics stack; touch targets **≥ 44px**.
- **≥ 1024px**: two columns — form **1.5fr**, preview **1fr**.
- Orientation: scrollable body `max-h-[95vh]`; content reflows without horizontal scroll.

## Dark mode

- Activate via ancestor **`.dark`** (Next.js / `html` class). All semantic colors invert through CSS variables; glass borders lighten in dark context.

## Brand alignment

- Plum + champagne accents, warm paper surfaces, calm medical tone (no promotional urgency).
- Primary action: plum gradient pill; secondary: ghost with glass border.

## Persistence note

The default admin client strips `price` / `price_text` / `pricing_config` from multipart `FormData` for create/update. Duration, `is_active`, and `treatment` (including `editorial_status` and workflow payloads) are persisted via `ProcedureDesignerModal`. Use dedicated pricing flows where catalog pricing must change.
