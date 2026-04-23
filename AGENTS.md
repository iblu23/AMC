# AMC Agent Configuration

Essential guidance for working on the AMC luxury medical platform. See `.github/copilot-instructions.md` for full Copilot policy.

## Developer Commands

```bash
# Standard validation (run before commit)
npm run lint && npm run typecheck && npm run build

# Development
npm run dev                    # Next.js dev server
npm run dev:turbo              # With Turbopack

# Database
npm run db:migrate             # Run migrations
npm run db:generate            # Generate migrations from schema
npm run db:studio              # Visual DB editor

# Rules sync (keep Copilot/Kilocode in sync)
npm run rules:materialize      # Copilot + .cursor/rules → .kilocode/rules
npm run rules:sync             # Materialize + copy to ~/.kilocode/rules
npm run rules:check            # Verify sync

# Testing
npm run test                   # Unit tests (vitest)
npm run integration-test       # Integration tests
npm run cennik:e2e             # Price list E2E tests

# Build
npm run build                  # Requires NODE_OPTIONS='--max-old-space-size=6144'
```

## Architecture

- **Next.js App Router only** — no Pages Router
- **Server Components by default** — client components only when needed
- **Strict TypeScript** — no `any` types
- **Database**: PostgreSQL (Neon) + Drizzle ORM
- **i18n**: `pl`, `en`, `de` via next-intl

## Key Files

| File | Purpose |
| ---- |---------|
| `src/app/layout.tsx` | Root layout |
| `src/app/[locale]/layout.tsx` | Locale layout |
| `next.config.ts` | Build + security + Sentry |
| `src/db/schema.ts` | Database schema |
| `DESIGN.md` | Visual tokens (glassmorphism) |

## Task-Specific Guidance

| Task | Read First |
|------|------------|
| New feature | `ai-docs/NEXT_STEPS.md` + `ai-docs/agent-rules.md` |
| Bug fix | `ai-docs/flows.md` + relevant section in `ai-docs/api-map.md` |
| Security | `ai-docs/SECURITY_REMEDIATION_GUIDE.md` |
| Architecture | `ai-docs/ARCHITECTURE_REFERENCE.md` |
| UI/Design | `DESIGN.md` + `ai-docs/components.md` |

## Mandatory Reading Order

For any code change, read these **in order** first (skips ~80% of code scanning):

1. `ai-docs/architecture.md` — System overview
2. `ai-docs/file-map.md` — File locations
3. `ai-docs/NEXT_STEPS.md` — Current priorities

## Skills (auto-selected)

- `amc-engineering` — Architecture, SSR/ISR, DB
- `amc-design` — Glassmorphism, UI components
- `amc-security` — WAF, auth, compliance
- `amc-performance` — Core Web Vitals, bundle analysis

## OpenCode CLI Agents

Invoke any agent with `@agent-name` (e.g. `@amc-engineering`). All agents are in `.opencode/agents/`.

| Agent | Description |
|-------|-------------|
| `@amc-engineering` | Full-stack architecture, SSR/ISR, Drizzle ORM, API routes, tests |
| `@amc-design` | Glassmorphism UI, DESIGN.md tokens, Tailwind, three.js, animations |
| `@amc-security` | WAF, JWT/Argon2/TOTP auth, RBAC, PII redaction, GDPR/HIPAA |
| `@amc-performance` | LCP/INP/CLS/TTFB, WebGL quality modes, bundle analysis, Lighthouse |
| `@amc-medical` | Luxury medical UX, YMYL E-E-A-T copy, GDPR/HIPAA patient content |
| `@antigravity-orchestrator` | Multi-step coordination, visual validation, cross-system research |
| `@ui-figma-pipeline` | Figma sync, design token normalization, Stitch MCP, snapshots |

## Graphify Knowledge Graph

Before answering architecture questions, read `graphify-out/GRAPH_REPORT.md` for god nodes and community structure. After modifying code, run `graphify update .`.