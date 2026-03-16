# AMC Platform - AI Documentation Index

**Version:** 2026.03.16  
**Last Updated:** 2026-03-16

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

| Document                 | Purpose                          |
| ------------------------ | -------------------------------- |
| [flows.md](flows.md)     | Critical workflows and processes |
| [roadmap.md](roadmap.md) | Codebase reading roadmap         |
| [prompts.md](prompts.md) | Common interaction patterns      |

### 🌐 Specialized Topics

| Document                                                                                        | Purpose                           |
| ----------------------------------------------------------------------------------------------- | --------------------------------- |
| [chatbot-prompt-inventory.md](chatbot-prompt-inventory.md)                                      | Chatbot prompts and configuration |
| [waf-roadmap.md](waf-roadmap.md)                                                                | WAF and security roadmap          |
| [DOCUMENTATION_AUDIT_REPORT_2026-03-04.md](DOCUMENTATION_AUDIT_REPORT_2026-03-04.md)            | Documentation audit findings      |
| [COMPLIANCE_GAP_ASSESSMENT_2026-03-11.md](../COMPLIANCE_GAP_ASSESSMENT_2026-03-11.md)           | GDPR/HIPAA/ISO compliance gaps    |
| [COMPLIANCE_REMEDIATION_ROADMAP_2026-03-11.md](../COMPLIANCE_REMEDIATION_ROADMAP_2026-03-11.md) | Compliance remediation plan       |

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

## Recent Changes (March 2026)

### ✅ Completed Features (This Week: 2026-03-16)

1. **Session Management System** (2026-03-16)
    - AdminSessionManager for session handling
    - User session overview and termination capabilities
    - Session timeout management

2. **Authentication Enhancements** (2026-03-16)
    - Email verification for admin users
    - Superadmin bootstrap fallback logic
    - SUPERADMIN_PASSWORD requirement in production
    - JWT_SECRET runtime validation
    - Rate limiting on auth, contact, optimize-image, testimonials endpoints

3. **Password Security** (2026-03-16)
    - NIST SP 800-63B compliant password policy
    - HaveIBeenPwned breach detection
    - Common password deny-list (200+ passwords)
    - Password history for reuse prevention

4. **Audit Sanitization** (2026-03-16)
    - PII redaction for audit logs
    - JWT/Bearer token scrubbing
    - GDPR/HIPAA/ISO 27001 compliance

### ✅ Completed Features (Previous Week: 2026-03-15)

    - Price catalog with dedicated tables (`price_catalog_entries`, `price_catalog_doctor_overrides`)
    - Doctor-specific pricing overrides
    - Price archiving and restoration (soft delete + permanent delete)
    - Price history tracking
    - Bulk delete/operations with pagination
    - AI form fill for pricing entries
    - Advanced pricing config with tax, promotions, dynamic rules
    - Currency preference persistence and exchange rate management

2. **Session Management System** (2026-03-14)
    - AdminSessionManager for session handling
    - User session overview and termination capabilities
    - Session timeout management

3. **Authentication Enhancements** (2026-03-14)
    - Email verification for admin users
    - Superadmin bootstrap fallback logic
    - SUPERADMIN_PASSWORD requirement in production
    - JWT_SECRET runtime validation
    - Rate limiting on auth, contact, optimize-image, testimonials endpoints

4. **Performance Optimizations** (2026-03-13)
    - Long task observer for unsupported entry types
    - WebGL context retrieval improvements
    - Performance observer setup optimization
    - PremiumBackgroundFallback will-change cleanup

5. **International SEO** (2026-03-12)
    - New sitemap entries for plastic surgery in USA, UK, Germany
    - Locale detection for international paths

6. **LandingHeader Updates** (2026-03-11)
    - International menu with dropdown functionality
    - Click outside detection
    - Responsive visibility using 'xl' breakpoint

### ✅ Completed Features

1. **Pricing & Currency System** (2026-03-12)
    - Price catalog with dedicated tables
    - Doctor-specific pricing overrides
    - Multi-currency display (PLN, EUR, USD, GBP)
    - Exchange rate management with admin controls
    - Currency preference persistence

2. **International Markets Expansion** (2026-03-11)
    - Plastic surgery landing pages for USA, UK, Germany
    - Country-specific pricing comparisons
    - Patient journey timelines
    - International FAQ sections
    - Sitemap entries for all markets

3. **Middleware Enhancements** (2026-03-10)
    - Third-party proxy path handling for GTM
    - Locale detection for international paths
    - Enhanced rewrite rules

4. **LandingHeader International Menu** (2026-03-09)
    - Dropdown functionality with click outside detection
    - International market navigation

5. **SEO Management System** (2026-03-04)
    - Procedure SEO with Polish transliteration
    - Staff SEO with Schema.org Physician support
    - Unified slug check API
    - Real-time SEO scoring

6. **Patient Content Management** (2026-03-03)
    - Content types: guide, preparation, faq, resource
    - Multi-language support
    - File attachments with download tracking
    - Admin interface with TranslationTabs

7. **News Block Editor** (2026-03-02)
    - Block-based editing with @dnd-kit
    - 12 block types supported
    - Undo/redo with keyboard shortcuts
    - Inline formatting toolbar

8. **Glassmorphism Design System** (2026-02-28)
    - Multi-layer glassmorphism components
    - Warm beige color palette
    - Scroll-triggered animations
    - Reduced motion support

### 🚨 Critical Issues

1. **Security Vulnerabilities** (2026-03-11)
    - 7 Critical: Missing authentication on API endpoints
    - 5 High: Error exposure, inconsistent auth
    - Pre-pentest audit: No-Go decision (2026-03-08)
    - See: [SECURITY_REMEDIATION_GUIDE.md](SECURITY_REMEDIATION_GUIDE.md)

2. **Compliance Gaps** (2026-03-11)
    - GDPR: Missing DPO, cross-border transfer, breach notification
    - HIPAA: Missing BAA, PHI encryption at rest, risk analysis
    - ISO 27001/27701: Partial implementation
    - See: [COMPLIANCE_GAP_ASSESSMENT_2026-03-11.md](../COMPLIANCE_GAP_ASSESSMENT_2026-03-11.md)

3. **Remediation Roadmap** (2026-03-11)
    - Phase 1 (Days 1-30): Critical security fixes
    - Phase 2 (Days 31-60): Compliance foundation
    - Phase 3 (Days 61-90): Advanced controls
    - Phase 4 (Days 91-120): Certification preparation
    - See: [COMPLIANCE_REMEDIATION_ROADMAP_2026-03-11.md](../COMPLIANCE_REMEDIATION_ROADMAP_2026-03-11.md)

---

## Agent Mode Selection

| Task Type               | Mode         | Rules File                                     |
| ----------------------- | ------------ | ---------------------------------------------- |
| Feature development     | Code         | `.kilocode/rules/code.md`                      |
| Bug investigation       | Debug        | `.kilocode/rules/debug.md`                     |
| Architecture planning   | Architect    | `.kilocode/rules/architect.md`                 |
| Code review             | Review       | `.kilocode/rules/review.md`                    |
| Security fixes          | Security     | `.kilocode/rules/amc.md` (Security section)    |
| Performance work        | Performance  | `.kilocode/rules/amc.md` (Performance section) |
| Analysis only           | Ask          | —                                              |
| Multi-step coordination | Orchestrator | —                                              |
| CI/CD work              | DevOps       | —                                              |

---

## Development Standards

### Stack (DO NOT CHANGE)

- **Frontend:** Next.js 15 App Router, TypeScript (strict), TailwindCSS
- **Runtime:** React 19.x
- **State:** @tanstack/react-query, zustand, Context
- **3D:** three + @react-three/fiber + drei
- **Backend:** Next route handlers, `src/server` controllers/services/repositories
- **Database:** PostgreSQL via Neon + pg + Drizzle ORM
- **i18n:** next-intl (locales: pl, en, de)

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
| `lib/logger.ts`               | Logging                              |
| `lib/withErrorHandling.ts`    | Error handling                       |
| `src/db/drizzle.ts`           | DB connection                        |
| `src/db/schema.ts`            | DB schema                            |

### Domain High-Value Files

When working with `src/domains/{domain}/`:

| File                  | Purpose                    |
| --------------------- | -------------------------- |
| `types/index.ts`      | Domain type definitions    |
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

### Document Status:\*\* Active

**Next Review:** 2026-03-23
**Owner:** AMC AGENT
