# AMC-VISION — Core Rules

These rules are STRICT. Prefer small, safe, incremental changes. Never introduce new frameworks or architectural rewrites.

---

## CORE PRINCIPLE

This is a production luxury medical platform. Every change must be: secure, fast, minimal, maintainable, backwards compatible. Do not prototype or hack.

---

## STACK (DO NOT CHANGE)

- **Frontend**: Next.js 15 App Router, TypeScript (strict), TailwindCSS, React 19.x
- **State**: @tanstack/react-query, zustand, Context
- **3D**: three + @react-three/fiber + drei
- **Backend**: Next route handlers (App Router), `src/server` (controllers/services/repositories)
- **Database**: PostgreSQL via Neon + pg + Drizzle ORM.
- ❌ NEVER use Prisma or other ORMs not specified.

---

## ARCHITECTURE RULES

- **ALWAYS**: Use `src/app` (App Router), prefer Server Components, keep components small.
- **NEVER**: Add pages router, new backend framework, duplicate business logic. `src/pages` and `legacy/` are deprecated.

---

## DATABASE & API

- **Database**: Write idempotent SQL via Drizzle. Backward compatible migrations. Schema: `src/db/schema.ts`
- **API**: `src/app/api/**/route.ts`. Use `lib/withErrorHandling.ts`, `lib/logger.ts`. Return `{ success, data?, error? }`.

---

## SECURITY & PERFORMANCE

- **Security**: Validate inputs, sanitize outputs. `middleware.ts`, `next.config.ts`, `lib/logger.ts` must remain intact.
- **Security Architecture**:
    - WAF (`src/server/security/waf.ts`): SQLi/XSS/LFI protection, anomaly scoring
    - Authentication: JWT-based via cookies, RBAC, 2FA/TOTP
    - PII Redaction: `lib/logger.ts` with sensitive key patterns
    - Security Headers: x-request-id, x-waf-mode, x-waf-action, x-waf-score
- **Security Audit (2026-03-05)**: 7 Critical, 5 High, 8 Medium, 4 Low vulnerabilities addressed
- **Documentation**: See `SECURITY_AUDIT_REPORT_2026-03-05.md`, `ai-docs/SECURITY_REMEDIATION_GUIDE.md`
- **Performance**: Lighthouse ≥ 90, load < 2s. Prefer SSR, lazy load, caching.
- **i18n**: `next-intl`. Locales: `pl`, `en`, `de`.
- **Theme**: `src/data/themePresets.ts`. Safari-safe colors.

---

## DESIGN PATTERNS (Glassmorphism)

### Color Palette

| Token                  | Hex     | Usage                                    |
| ---------------------- | ------- | ---------------------------------------- |
| `--beige-richest-hex`  | #cea378 | Champagne gold accent, highlights        |
| `--beige-cashmere-hex` | #e4dde2 | Light backgrounds (soft warm white)      |
| `--beige-iris-hex`     | #eae4ec | Secondary backgrounds (light lavender)   |
| `--dark-plum`          | #2e192b | Base text, dark backgrounds (soft plum)  |
| `--glass-violet`       | #8b5cf6 | Purple glass border accent (20% opacity) |

- **Scrolled state**: `bg-transparent backdrop-blur-none shadow-none border border-transparent`
- **Default state**: `bg-transparent backdrop-blur-none border border-transparent`
- Components: `LandingHeader` (transparent, scroll-aware), `MedicalHeader` (silk layer effects)

### GlassPanel Multi-Layer Glassmorphism

- **Layer 0**: Ambient glow behind card (`blur-2xl`)
- **Layer 1**: Purple/gold glow effect
- **Layer 2**: Gradient border frame using `linear-gradient(135deg, rgba(255,255,255,0.5) 0%, rgba(255,255,255,0.15) 50%, rgba(206, 162, 119, 0.35) 100%)`
- **Layer 3**: Main glass panel with backdrop blur
- **Layer 4**: Inner glass with `bg-gradient-to-br from-white/45 via-white/30 to-white/40`
- **Layer 5**: Radial highlights (`ellipse at 30% 0%` and `ellipse at 70% 100%`)

### Animations

- **Scroll-triggered animations**: Components animate into view with refined timing using Framer Motion
- **Wave pattern animation**: Staggered entrance animation based on row/column position
- **Reduced motion support**: Use CSS `prefers-reduced-motion` and Framer Motion's `useReducedMotion`

### Enhanced Components

| Component     | Key Features                                           |
| ------------- | ------------------------------------------------------ |
| StaffCarousel | Premium glass cards, wave animations, hover effects    |
| GlassPanel    | Gradient borders, radial highlights, scroll animations |
| HeroSection   | Premium logo section, animated gradient                |
| Partners      | Glassmorphism section design                           |
| Testimonials  | Navigation, enhanced card styling                      |
| News          | Premium glassmorphism design                           |

---

## FILE CONVENTIONS

Components → PascalCase
Hooks → `use*`
API routes → `src/app/api/**/route.ts`
Providers → `src/app/providers/index.tsx`
Domains → `src/domains/{domain}/{types,validation,services}/`

### Domain-Driven Structure

New domain modules follow this pattern (see `src/domains/medical-travel/`):

```
src/domains/{domain}/
├── types/           # Domain types and interfaces
├── validation/      # Input validation logic
├── services/        # Business logic and API clients
│   └── __tests__/   # Vitest test files
└── index.ts         # Public exports
```

---

## AI OPTIMIZATION & WORKFLOW

- **Read Order**: ALWAYS read `ai-docs/*` files first (architecture, file-map, api-map, etc.).
- **Workflow**: Discover (Docs first) → Plan (Smallest safe change) → Implement → Verify (Build/Tests/Types) → Summarize.
- **Completion**: Task complete only if Build, Tests, and Types pass.
