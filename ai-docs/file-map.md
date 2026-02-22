# File Map

## Root

- `src/app` — App Router pages, layouts, API handlers.
- `src/components` — UI modules (marketing, admin, effects, 3D).
- `src/hooks` — reusable UI/data hooks.
- `src/lib` + `lib` — runtime utilities (db, logger, wrappers).
- `src/utils` — shared helpers (performance, validation, sanitization).
- `public` — static assets.
- `tests` — Playwright E2E tests.
- `scripts` — migration/maintenance scripts.

Note: repository also includes `ai-docs/` (agent guidance & architecture notes), `legacy/` (deprecated Vite app), and `src/server/` utilities used by route handlers.

## High-Value Paths

- `src/app/layout.tsx` — root metadata/layout.
- `src/app/[locale]/layout.tsx` — locale provider composition.
- `src/app/[locale]/(marketing)/layout.tsx` — shared marketing shell.
- `middleware.ts` — locale + request-id middleware.
- `next.config.ts` — build/runtime tuning + security headers.
- `src/app/providers/index.tsx` — app-level client providers.
- `.github/copilot-instructions.md` — canonical Copilot/agent operating rules.
- `ai-docs/agent-rules.md` — AI-docs-first workflow contract.
- `.claude/agents/AMC AGENT.agent.md` — Claude agent profile aligned to repo constraints.
- `scripts/sync-copilot-rules.js` — sync/check helper for external rules mirror.

- `tests/` — Playwright E2E and unit test specs (uses `vitest` + `@playwright/test`).
- Storybook tooling is present via dependencies/scripts in `package.json`; check workspace config before relying on Storybook tasks.
