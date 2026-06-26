# AMC Platform — Configuration Policy

## Principle

**Configuration over coding.** No clinic-specific value may be hardcoded in application source files. All tenant-specific values must be loadable from configuration or the database.

## Configuration Hierarchy

Highest priority wins:

1. Database `tenants.config` JSONB
2. Tenant overlay file (`tenant.config.json` + `tenant-assets/{slug}/`)
3. Environment variables
4. Mesh runtime config (`config/runtime.json`)
5. Platform defaults (`packages/platform-config/src/index.ts`)

## What Must Be Configurable

| Category | Examples | Target |
|----------|----------|--------|
| Identity | Clinic name, legal name, founder | `tenant.config.json` |
| Contact | Email, phone, address, opening hours | `tenant.config.json` / `clinic_nap_settings` |
| Branding | Logo, favicon, colors, fonts, tone | `tenant.config.json` / `tenant-assets/` |
| SEO | Site URL, title, description, image | `tenant.config.json` / `site_settings` |
| Routes | Slugs per locale | `messages/*.json` / `tenant.config.json` |
| Security | CSP sources, WAF countries | `tenant.config.json` |
| Features | Chatbot, travel, SEO Command Center | `tenant.config.json` + `plugin_registry` |
| Integrations | SMTP, Sentry, Google Maps, hCaptcha | Environment variables / `tenant.config.json` |
| Performance | Route budgets | `src/config/performanceBudgets.ts` + `tenant.config.json` |
| Notifications | Email templates, recipients | `tenant.config.json` |

## What May Remain in Source

- Platform security headers
- Universal validation rules
- Framework wiring
- Design-system primitives (without clinic-specific values)
- Generic utility functions

## Validation

- `TenantConfig` is validated by the Zod schema in `packages/platform-config`.
- Validation runs at build time and at runtime on every tenant resolution.
- Missing required fields fail loudly in production.

## Environment Variables

`.env.example` must contain placeholders only, not AMC-specific defaults. AMC values belong in `tenant.config.json`.

## Audit

Run `npx tsx scripts/audit-hardcoded-values.ts` to detect hardcoded values. The `eslint-rules/no-amc-literals` rule blocks new hardcoded literals in CI.

## Change Process

1. Identify the value in the codebase.
2. Decide the correct target (config, i18n, database table, env var).
3. Add the field to the `TenantConfig` schema if needed.
4. Migrate the value in `tenant.config.json` for AMC.
5. Remove the hardcoded value from source.
6. Run the audit scanner to confirm removal.
