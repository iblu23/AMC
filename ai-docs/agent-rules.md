# Agent Rules: AI-Docs First

Purpose: ensure all agents consult the concise AI optimization docs before scanning or editing source code.

## Mandatory Reading Order

ALWAYS read these `ai-docs/*` files first (in this order when present):

1. `ai-docs/architecture.md`
2. `ai-docs/file-map.md`
3. `ai-docs/api-map.md`
4. `ai-docs/components.md`
5. `ai-docs/dependencies.md`
6. `ai-docs/flows.md`
7. `ai-docs/glossary.md`
8. `ai-docs/prompts.md`

## Rules

- Treat the docs as authoritative context for architecture, file locations, and project constraints
- Only re-scan code if:
    - the required information is missing from `ai-docs/*`, or
    - a change was made that the docs do not reflect, or
    - the user explicitly requests a full repo scan
- When you proceed to modify code, explicitly list which `ai-docs/*` files you read and confirm no contradictions were found
- Keep the docs updated when you make any architecture-level changes

## Stack Guardrails (Current)

- Runtime: Next.js 15 App Router + React 19 + TypeScript strict
- i18n: `next-intl` with locales `pl`, `en`, `de` and `localePrefix: 'always'`
- Data layer: PostgreSQL via Drizzle ORM (`src/db/*`, `drizzle.config.ts`)
- API: Next route handlers in `src/app/api/**/route.ts`, with domain logic in `src/server/**`
- Domain modules: `src/domains/**` for encapsulated business logic (auth, booking, payments, procedures)

## Rules Source of Truth

- Canonical agent rule file: `.github/copilot-instructions.md`
- Local mirror sync/check is managed by:
    - `npm run rules:sync`
    - `npm run rules:check`
    - `scripts/sync-copilot-rules.js`
- If behavior guidance drifts, update the canonical file first, then re-sync mirrors

## Usage

Include a short line in your response stating which `ai-docs/*` files you consulted before proceeding.

## Priority

This rule takes precedence over general code exploration patterns. AI docs reduce context and prevent unnecessary file scanning.
