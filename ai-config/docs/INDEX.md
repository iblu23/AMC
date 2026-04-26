# AMC Platform - AI Documentation Index

**Version:** 2026.04.23  
**Last Updated:** 2026-04-23

---

## Quick Navigation

### 🚨 Critical (Read First)

| Document                                                                                | Purpose                             | Priority       |
| --------------------------------------------------------------------------------------- | ----------------------------------- | -------------- |
| [NEXT_STEPS.md](NEXT_STEPS.md)                                                          | Current priorities and action items | **START HERE** |
| [SECURITY_REMEDIATION_GUIDE.md](SECURITY_REMEDIATION_GUIDE.md)                          | Security vulnerabilities and fixes  | **URGENT**     |
| [SECURITY_AUDIT_REPORT_2026-03-05.md](../SECURITY_AUDIT_REPORT_2026-03-05.md)           | Full security audit findings        | High           |
| [SECURITY_PRE_PENTEST_AUDIT_2026-03-08.md](../SECURITY_PRE_PENTEST_AUDIT_2026-03-08.md) | Pre-pentest audit - No-Go decision  | High           |
| [SECURITY_AUDIT_SUMMARY_2026-03-07.md](../SECURITY_AUDIT_SUMMARY_2026-03-07.md)         | Security audit executive summary    | High           |

### 📚 Core Documentation

| Document                                               | Purpose                                          |
| ------------------------------------------------------ | ------------------------------------------------ |
| [agent-rules.md](agent-rules.md)                       | **MANDATORY**: Agent behavior and workflow rules |
| [architecture.md](architecture.md)                     | System architecture overview                     |
| [ARCHITECTURE_REFERENCE.md](ARCHITECTURE_REFERENCE.md) | Comprehensive technical reference                |
| [file-map.md](file-map.md)                             | File locations and purposes                      |
| [api-map.md](api-map.md)                               | API endpoints and data flow                      |

### 🎨 Design & Components

| Document                           | Purpose                          |
| ---------------------------------- | -------------------------------- |
| [components.md](components.md)     | Component hierarchy and patterns |
| [dependencies.md](dependencies.md) | Key dependencies and versions    |
| [glossary.md](glossary.md)         | Terminology and design system    |

### 🔄 Workflows

| Document                             | Purpose                          |
| ------------------------------------ | -------------------------------- |
| [flows.md](flows.md)                 | Critical workflows and processes |
| [roadmap.md](roadmap.md)             | Codebase reading roadmap         |
| [prompts.md](prompts.md)             | Common interaction patterns      |
| [skill-routing.md](skill-routing.md) | Automatic skill selection layer  |

### 🌐 Specialized Topics

| Document                                                                                        | Purpose                           |
| ----------------------------------------------------------------------------------------------- | --------------------------------- |
| [chatbot-prompt-inventory.md](chatbot-prompt-inventory.md)                                      | Chatbot prompts and configuration |
| [waf-roadmap.md](waf-roadmap.md)                                                                | WAF and security roadmap          |
| [DOCUMENTATION_AUDIT_REPORT_2026-03-04.md](DOCUMENTATION_AUDIT_REPORT_2026-03-04.md)            | Documentation audit findings      |
| [COMPLIANCE_GAP_ASSESSMENT_2026-03-11.md](../COMPLIANCE_GAP_ASSESSMENT_2026-03-11.md)           | GDPR/HIPAA/ISO compliance gaps    |
| [COMPLIANCE_REMEDIATION_ROADMAP_2026-03-11.md](../COMPLIANCE_REMEDIATION_ROADMAP_2026-03-11.md) | Compliance remediation plan       |

### 🆕 Added 2026-03-29 → 2026-04-23

| Document                                                                                                 | Purpose                                                                   |
| -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| [agent-platform.md](agent-platform.md)                                                                   | In-repo AMC multi-agent platform (`amc-agents/`, ParallelExecutionEngine) |
| [admin-analytics-premium-redesign.md](admin-analytics-premium-redesign.md)                               | Admin analytics premium redesign spec                                     |
| [price-manager-subcategories.md](price-manager-subcategories.md)                                         | Managed subcategories flow for PriceManager                               |
| [currency-exchange-integration.md](currency-exchange-integration.md)                                     | NBP exchange-rate source integration + margins                            |
| [procedure-editorial-rewrite-plan.md](procedure-editorial-rewrite-plan.md)                               | Procedure editorial rewrite plan                                          |
| [procedures/PHASE12_INTEGRATION.md](procedures/PHASE12_INTEGRATION.md)                                   | Procedure Phase-12 integration readiness                                  |
| [phase-11-technical-seo.md](phase-11-technical-seo.md)                                                   | Phase-11 technical SEO deliverables                                       |
| [observability/unified-performance-observability.md](observability/unified-performance-observability.md) | Unified performance + RUM observability contract                          |
| [design-system-refactor/](design-system-refactor/)                                                       | Design-system refactor multi-step artifacts (steps 1–12)                  |
| [skill-map/](skill-map/)                                                                                 | Skill manifests: `assistant.json`, `conversion.json`, `medical.json`      |
| **SEO Command Center v2** (2026-04-23)                                                              | 11-panel shell, Google Search Console + GA4 + CrUX, E-A-T signals, sitemap XML, bulk actions |
| **Performance Orchestrator** (2026-04-23)                                                          | Server-side data fetching, no TanStack Query runtime, deferred rendering               |
| **LLM Rate Limiting** (2026-04-23)                                                                    | Circuit breaker pattern for API calls                                         |

### Core platform systems

| Path                                           | Purpose                                                                                   |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------- |
| **Pricing System**                             | Comprehensive pricing system documentation                                                |
| [ai-docs/pricing-system.md](pricing-system.md) | /cennik page, UnifiedPriceList, pricing components, hooks, services, stores, APIs, schema |

### Cross-repo design/agent artifacts (non-`ai-docs/`)

| Path                                                                       | Purpose                               |
| -------------------------------------------------------------------------- | ------------------------------------- |
| `src/components/pricing/UNIFIED_PRICELIST_FRONTEND_CONTENT.md`             | Unified price list content contract   |
| `src/components/pricing/CATEGORY_UX_LOGIC.md`                              | Pricing category UX logic             |
| `src/components/pricing/DESIGN_SYSTEM.md`                                  | Pricing-local design tokens reference |
| `src/components/pricing/PRICE_DISPLAY_GUIDE.md`                            | Price display & currency rules        |
| `src/components/pricing/TEST_PLAN.md`                                      | Unified price list test plan          |
| `src/features/procedures/components/TreatmentProcedureModal.acceptance.md` | Treatment procedure modal acceptance  |
| `amc-agents/README.md`                                                     | Multi-agent platform entry            |
| `amc-context/changelog.md`                                                 | Context-shard changelog               |
| `amc-infrastructure/validation/README.md`                                  | Validation pipeline contract          |
| `amc-memory/README.md`                                                     | Encrypted memory subsystem            |
| `amc-systems/` (16 files)                                                    | 21-system mesh implementations      |

---

## For Different Tasks

### 🔒 Security Work

1. Read: [SECURITY_REMEDIATION_GUIDE.md](SECURITY_REMEDIATION_GUIDE.md)
2. Read: [SECURITY_AUDIT_REPORT_2026-03-05.md](../SECURITY_AUDIT_REPORT_2026-03-05.md)
3. Read: [SECURITY_PRE_PENTEST_AUDIT_2026-03-08.md](../SECURITY_PRE_PENTEST_AUDIT_2026-03-08.md)
4. Review: [middleware.ts](../middleware.ts)
5. Review: [lib/withErrorHandling.ts](../lib/withErrorHandling.ts)

### 📋 Compliance Work

1. Read: [COMPLIANCE_GAP_ASSESSMENT_2026-03-11.md](../COMPLIANCE_GAP_ASSESSMENT_2026-03-11.md)
2. Read: [COMPLIANCE_REMEDIATION_ROADMAP_2026-03-11.md](../COMPLIANCE_REMEDIATION_ROADMAP_2026-03-11.md)
3. Review: GDPR/HIPAA/ISO 27001 gaps and remediation plan

### ✨ New Features

1. Read: [NEXT_STEPS.md](NEXT_STEPS.md) - Check current priorities
2. Read: [agent-rules.md](agent-rules.md) - Understand workflow
3. Read: [architecture.md](architecture.md) - Understand system
4. Read: [roadmap.md](roadmap.md) - Explore codebase

### 🐛 Bug Fixes

1. Read: [agent-rules.md](agent-rules.md) - Check Debug mode rules
2. Read: [flows.md](flows.md) - Understand affected workflow
3. Read: [api-map.md](api-map.md) or [components.md](components.md) - Find relevant code

### 🏗️ Architecture Changes

1. Read: `.kilocode/rules/architect.md` - Architecture mode rules
2. Read: [ARCHITECTURE_REFERENCE.md](ARCHITECTURE_REFERENCE.md)
3. Read: [architecture.md](architecture.md)
4. Follow: Output format requirements in architect rules

---

## Stack (DO NOT CHANGE)

| Layer    | Technology                                                                       |
| -------- | -------------------------------------------------------------------------------- |
| Frontend | Next.js 16.2.1 App Router, TypeScript 5.9.3 (strict), TailwindCSS 3.4.19         |
| Runtime  | React 19.2.4                                                                     |
| State    | @tanstack/react-query 5.90.20, zustand 5.0.11, Context                           |
| 3D       | three 0.183.2 + @react-three/fiber 9.5.0 + @react-three/drei 10.7.7              |
| Backend  | Next route handlers (App Router), `src/server` controllers/services/repositories |
| Database | PostgreSQL via Neon + pg 8.18.0 + Drizzle ORM 0.45.1                             |
| i18n     | next-intl 4.8.3 (locales: pl, en, de)                                            |

---

## Agent Mode Selection

| Task Type               | Mode         | Rules File                                                    |
| ----------------------- | ------------ | ------------------------------------------------------------- |
| Feature development     | Code         | `~/.kilocode/rules/code.md` (synced via `npm run rules:sync`) |
| Bug investigation       | Debug        | `~/.kilocode/rules/debug.md`                                  |
| Architecture planning   | Architect    | `~/.kilocode/rules/architect.md`                              |
| Code review             | Review       | `~/.kilocode/rules/review.md`                                 |
| Security fixes          | Security     | `~/.kilocode/rules/security.md`                               |
| Performance work        | Performance  | `~/.kilocode/rules/performance.md`                            |
| Design/UI work          | Design       | `~/.kilocode/rules/design.md`                                 |
| Analysis only           | Ask          | —                                                             |
| Multi-step coordination | Orchestrator | —                                                             |
| CI/CD work              | DevOps       | —                                                             |

---

## Security Architecture

| Component         | Location                                          | Purpose                                   |
| ----------------- | ------------------------------------------------- | ----------------------------------------- |
| WAF               | `src/server/security/waf.ts`                      | SQLi/XSS/LFI protection, anomaly scoring  |
| Password Policy   | `src/server/security/passwordPolicy.ts`           | NIST SP 800-63B compliance, HIBP checking |
| Audit Sanitizer   | `src/server/security/auditSanitizer.ts`           | PII redaction in audit logs               |
| Authentication    | `middleware.ts`, `src/server/services/auth/core/` | JWT-based auth, RBAC                      |
| 2FA/TOTP          | `src/server/security/totp.ts`                     | Two-factor authentication                 |
| Password Security | `src/server/security/passwordHasher.ts`           | Bcrypt hashing                            |
| Encryption        | `src/server/security/encryption.ts`               | Data encryption                           |
| PII Redaction     | `lib/logger.ts`                                   | Log sanitization                          |

### Modular Auth Core (`src/server/services/auth/core/`)

| Module         | Purpose                                    |
| -------------- | ------------------------------------------ |
| `tokens.ts`    | JWT signing, verification, request parsing |
| `session.ts`   | Login, logout, session management          |
| `passwords.ts` | Registration, password change, validation  |
| `webauthn.ts`  | 2FA/WebAuthn registration/authentication   |
| `legacy.ts`    | Backward compatibility wrapper             |

---

## Key Platform Features

### Location-Based SEO

- **Dynamic procedure-location pages**: `/zabiegi/{procedure-slug}/{location-slug}`
- **Schema.org markup** with speakable properties for voice search
- **Service area**: 500km GeoCircle around Szczecin (Poland + Germany)
- **Duplicate detection**: SimHash-based fingerprinting
- **AI content generation**: Queue-based job system

### International Patient Pages (Medical Tourism)

- `/plastic-surgery-usa-patients` - American patients
- `/plastic-surgery-uk-patients` - British patients
- `/plastic-surgery-germany-patients` - German patients
- `/international-plastic-surgery-poland` - General international

### Pricing System

- **Price catalog**: Dedicated pricing records for procedures
- **Doctor overrides**: Individual doctor pricing
- **Currency support**: PLN base with EUR, USD, GBP display
- **Exchange rates**: Commercial margins with configurable rounding
- **Updates (2026-04-23)**: `showFromIndicator`, `showFromLabelDoctor`/`showFromLabelGeneral`, subcategory reordering, Performance Orchestrator

### SEO Command Center v2

- **Dynamic robots.txt**: Generated from database settings
- **Google Search Console API**: Index status monitoring
- **GA4 + CrUX API**: Performance data integration
- **E-A-T signals**: Expert author markup
- **Link health monitoring**: Broken link detection
- **Custom sitemap XML**: Per-entity sitemaps
- **Bulk actions**: Mass edit + changelog

### LLM Rate Limiting

- **Circuit breaker**: Prevents cascade failures
- **Per-endpoint limits**: Configurable rate caps
- **SSE/analytics exemption**: Higher limits for streaming + analytics

---

## Development Standards

### Architecture Rules

- ✅ Use `src/app` (App Router) exclusively
- ✅ Prefer Server Components by default
- ✅ Client Components only when necessary
- ✅ Follow existing patterns
- ❌ Never add Pages Router
- ❌ Never add new backend framework
- ❌ Never use Prisma or additional ORMs
- ❌ Never modify `src/pages` or `legacy/`

### Before Finishing (MANDATORY)

```bash
npm run typecheck && npm run lint && npm run build
```

**If any fail → fix before returning.**

---

## Key Files Reference

### High-Value Files (Always Check)

| File                          | Purpose                              |
| ----------------------------- | ------------------------------------ |
| `src/app/layout.tsx`          | Root layout                          |
| `src/app/[locale]/layout.tsx` | Locale layout                        |
| `src/app/providers/index.tsx` | Providers                            |
| `middleware.ts`               | Locale + trace-id + security headers |
| `next.config.ts`              | Build + security config              |
| `lib/logger.ts`               | Logging + PII redaction              |
| `lib/withErrorHandling.ts`    | Error handling                       |
| `src/db/drizzle.ts`           | DB connection                        |
| `src/db/schema.ts`            | DB schema                            |

### Feature High-Value Files

When working with `src/features/{feature}/`:

| File                  | Purpose                    |
| --------------------- | -------------------------- |
| `types/index.ts`      | Feature type definitions   |
| `validation/index.ts` | Input validation logic     |
| `services/index.ts`   | Business logic entry point |

---

## Getting Started

### For New Agents

1. Read: [agent-rules.md](agent-rules.md) - **MANDATORY**
2. Read: [NEXT_STEPS.md](NEXT_STEPS.md) - Current priorities
3. Read: [architecture.md](architecture.md) - System overview
4. Select appropriate mode based on task
5. Follow mode-specific rules

### For Existing Agents

1. Check: [NEXT_STEPS.md](NEXT_STEPS.md) - What's changed
2. Review: Recent commits in CHANGELOG.md
3. Verify: Security status in [SECURITY_REMEDIATION_GUIDE.md](SECURITY_REMEDIATION_GUIDE.md)
4. Continue with assigned task

---

## Support

- **Security Issues:** [SECURITY_REMEDIATION_GUIDE.md](SECURITY_REMEDIATION_GUIDE.md)
- **Compliance Questions:** [COMPLIANCE_GAP_ASSESSMENT_2026-03-11.md](../COMPLIANCE_GAP_ASSESSMENT_2026-03-11.md)
- **Architecture Questions:** [ARCHITECTURE_REFERENCE.md](ARCHITECTURE_REFERENCE.md)
- **API Patterns:** [api-map.md](api-map.md)
- **Component Patterns:** [components.md](components.md)
- **Workflows:** [flows.md](flows.md)

---

### Document Status: Active

**Next Review:** 2026-05-10
**Owner:** AMC AGENT
