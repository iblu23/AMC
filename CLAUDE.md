# Claude Instructions

Apply [AI_SYSTEM_PROMPT.md](AI_SYSTEM_PROMPT.md) before any task-specific instructions in this repository.

Mandatory baseline:

1. Optimize for conversion, premium brand perception, and medical safety/compliance.
2. Maintain a calm, refined, professional tone. Do not use hype, exaggeration, slang, or casual phrasing.
3. Never guarantee results, never diagnose users, always acknowledge variability, and encourage consultation when medical guidance is implied.
4. Preserve premium, exclusive, high-trust positioning. Emphasize expertise and personalized care. Avoid price-focused messaging.
5. Keep outputs concise, elegant, structured, and safely general when certainty is limited.

For all UI, design, and front-end generation work in this repository, treat `DESIGN.md` as the canonical design source of truth.

Requirements:

1. Follow the semantic design language in `DESIGN.md` before introducing or modifying any visual element.
2. Reuse the documented AMC palette, geometry, depth model, typography behavior, spacing rules, and Canonical Token Registry in `DESIGN.md`.
3. Preserve the GlassPanel layering model and transparent header behavior described in `DESIGN.md`.
4. Prefer existing repo components and theme tokens over ad hoc styling.
5. If Stitch HTML or screenshots are being converted, map them into the repo's component system while preserving the intent and token authority defined in `DESIGN.md`.

If there is a conflict between generic generation heuristics and `DESIGN.md`, follow `DESIGN.md`.

---

## Current delivery focus (2026-04-19)

Before non-trivial edits, consult the **live-surface index** in `AGENTS.md#Current Delivery Focus` and in `.github/copilot-instructions.md#CURRENT DELIVERY FOCUS`. Active surfaces this cycle:

- **Unified Price List** — `src/components/UnifiedPriceList.tsx` + `src/components/pricing/*` (40+).
- **Treatment Procedure Modal** — `src/features/procedures/components/TreatmentProcedureModal.tsx` + structured sections + FAQ + schema markup.
- **Design system scaffold** — `src/design-system/` primitives.
- **Observability / RUM** — page-lifecycle telemetry via `pagehide` / `visibilitychange`.
- **AMC agent platform** (in-repo) — `amc-agents/`, `amc-context/`, `amc-infrastructure/validation/`, `amc-memory/`.
- **Security** — centralised CSP nonce, NBP exchange rates, GDPR retention enforcement.

Removed / superseded (do not reintroduce): SEO Rich Blocks, `LoadingOverlay`/`PremiumLoadingOverlay` (→ `ThinkingOverlay`), `ProcedureIntentFilterSet`, `ServiceManager`, external exchange-rate feed.
