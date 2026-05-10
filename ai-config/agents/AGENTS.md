# AMC Agent Configuration

Canonical AI/IDE configuration lives under `ai-config/`. Legacy paths such as `ai-docs/`, `.cursor/rules/`, `.agents/skills/`, and `.github/copilot-instructions.md` are generated adapters; run `npm run ai-config:sync` after editing canonical files.

## Mandatory Reading Order

For any code change, read **in order**:

1. `ECC-AMC-MASTER-DOCS.md` — Single-file context reduction layer. Load this instead of scanning both repos individually.
2. `ai-docs/KNOWLEDGE_GRAPH_SUMMARY.md` — Graph audit snapshot; read **before** reading AMC application source files.
3. `ai-docs/architecture.md` — System overview
4. `ai-docs/file-map.md` — File locations
5. `ai-docs/roadmap.md` -> The "Why" and "Where we are going"
6. `ai-docs/NEXT_STEPS.md` -> The immediate priority (Prevents scope creep)

## Developer Commands

```bash
# Standard validation (run before commit)
npm run lint && npm run typecheck && npm run build

# Dev variants
npm run dev:turbo              # Turbopack
npm run clean:next              # Clean build cache
npm run recover:dev             # Kill dev, clean, restart stable

# Database
npm run db:migrate              # Run migrations
npm run db:generate             # Generate from schema
npm run db:studio               # Visual editor
npm run db:validate             # Validate migration integrity

# Testing
npm run test                    # Unit tests (vitest)
npm run test:watch              # Watch mode
npm run test:coverage           # With coverage
npm run integration-test        # Integration suite
npm run cennik:e2e              # Playwright E2E (price list)

# Build
npm run build                   # Requires NODE_OPTIONS='--max-old-space-size=6144'
npm run analyze                 # Bundle analysis (ANALYZE=true)
```

## Architecture

- **Next.js 16 + React 19** — App Router only (no Pages Router)
- **Server Components by default** — client only when needed
- **Strict TypeScript** — no `any`
- **Database**: PostgreSQL (Neon) + Drizzle ORM
- **i18n**: `pl`, `en`, `de` via next-intl
- **3D**: Three.js + R3F + Drei (lazy-loaded, never in critical path)

## Key Files

| File                          | Purpose                                   |
| ----------------------------- | ----------------------------------------- |
| `src/app/layout.tsx`          | Root layout                               |
| `src/app/[locale]/layout.tsx` | Locale layout                             |
| `next.config.ts`              | Build + security + Sentry + cache headers |
| `src/db/schema.ts`            | Database schema                           |
| `src/server/config/env.ts`    | Zod env validation                        |
| `DESIGN.md`                   | Canonical visual token registry           |

## Mandatory Reading Order

For any code change, read **in order**:

1. `ai-docs/KNOWLEDGE_GRAPH_SUMMARY.md` — Graph audit snapshot of the repo; read **before** opening application source files.
2. `ai-docs/architecture.md` — System overview
3. `ai-docs/file-map.md` — File locations
4. `ai-docs/NEXT_STEPS.md` — Current priorities

**In-editor orchestration** follows this mesh in **Cursor** (Cursor Agent + `.cursor/rules`), **GitHub Copilot**, **Kilocode** (synced rules), and **Windsurf** (`.windsurfrules`); each product uses its own model settings. After the graph summary, run `python AMC_LangChain.py /path/to/AMC` only when you need the optional Python launcher or mesh probe (`--task`); see `AMC_LangChain.py` docstring.

## Task-Specific

| Task         | Read First                                                    |
| ------------ | ------------------------------------------------------------- |
| New feature  | `ai-docs/NEXT_STEPS.md` + `ai-docs/agent-rules.md`            |
| Bug fix      | `ai-docs/flows.md` + relevant section in `ai-docs/api-map.md` |
| Security     | `ai-docs/SECURITY_REMEDIATION_GUIDE.md`                       |
| Architecture | `ai-docs/ARCHITECTURE_REFERENCE.md`                           |
| UI/Design    | `DESIGN.md` + `ai-docs/components.md`                         |

## Code Rules

- **Files > 300 lines**: Split into `/core`, `/intelligence`, `/infrastructure`
- **Microinteractions**: Always include `duration-200 ease-in-out` transitions
- **WCAG AAA**: `aria-*` attributes, contrast > 7:1 on consultation/pricing surfaces
- **Medical-safe copy**: No guarantees, no diagnosis, variability-aware language

## Live Surfaces (minimal edits only)

Do not silently rewrite these. Read module docs first.

- Unified Price List: `src/components/UnifiedPriceList.tsx`, `src/components/pricing/*`
- Treatment Procedure Modal: `src/features/procedures/components/TreatmentProcedureModal.tsx`
- Design system: `src/design-system/{tokens,primitives,components}`
- Observability/RUM: `src/components/RealUserMonitoring.tsx`, `src/lib/analytics/*`
- Agent platform: `amc-agents/`, `amc-infrastructure/`, `amc-memory/`

## Removed/Superseded (do not reintroduce)

- `LoadingOverlay`, `PremiumLoadingOverlay` → `ThinkingOverlay`
- `ProcedureIntentFilterSet`, `ServiceManager`
- External exchange-rate feed (NBP only now)

## Skills

Invoke with `@skill-name` (e.g. `@amc-engineering`):

| Skill                      | Focus                                     |
| -------------------------- | ----------------------------------------- |
| `amc-engineering`          | SSR/ISR, Drizzle ORM, API routes          |
| `amc-design`               | Glassmorphism, DESIGN.md tokens, Tailwind |
| `amc-security`             | WAF, JWT/Argon2/TOTP, RBAC, GDPR/HIPAA    |
| `amc-performance`          | LCP/INP/CLS, WebGL quality modes, bundle  |
| `amc-medical`              | YMYL E-E-A-T, patient content, GDPR       |
| `amc-performance`          | Core Web Vitals, bundle analysis          |
| `antigravity-orchestrator` | Multi-step tasks, visual validation       |
| `ui-figma-pipeline`        | Figma sync, design token normalization    |

## Graphify

The graph summary is mandatory in **Mandatory Reading Order** above (before source code). After modifying code, run `/graphify . --update` so the summary stays current.

## SEO Sentinel

Tuning file: `src/config/seoSentinelProfiles.ts`. Profiles: `procedures`, `staff`, `news`, `local-seo`, `patient-content`. Adjust `weights.*` and `thresholds.green/yellow/publish`.

## Admin First Login

Set `SUPERADMIN_EMAIL`, `SUPERADMIN_PASSWORD`, `NEXT_PUBLIC_SUPERADMIN_EMAIL_HINT`. Optionally `SUPERADMIN_LOGIN_ALIASES` for legacy emails.
