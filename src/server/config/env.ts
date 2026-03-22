import { z } from 'zod';
import { log } from '@/lib/logger';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const optionalString = z.string().trim().optional();
const optionalEmail = z.string().trim().email().optional();
const positiveIntString = z.string().trim().regex(/^\d+$/).optional();

// ---------------------------------------------------------------------------
// Schema — production-critical environment variables
//
// This validates all env vars that MUST be present (or meet minimum strength)
// for a safe production deployment.  Optional vars are validated for format
// only when provided.
// ---------------------------------------------------------------------------

const serverEnvSchema = z.object({
    // ── Core ────────────────────────────────────────────────────────────
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),

    // ── Database (at least one connection string required) ──────────────
    DATABASE_URL: optionalString,
    data_DATABASE_URL: optionalString,
    POSTGRES_URL: optionalString,
    data_POSTGRES_URL: optionalString,

    // ── Auth — secrets (minimum 32 chars in production) ─────────────────
    JWT_SECRET: optionalString,
    AUTH_ENCRYPTION_KEY: optionalString,

    // ── Auth — password policy (optional — have sensible defaults) ──────
    AUTH_PASSWORD_MIN_LENGTH: positiveIntString,
    AUTH_HIBP_CHECK: optionalString,
    AUTH_PASSWORD_HISTORY_DEPTH: positiveIntString,

    // ── Auth — TTLs ────────────────────────────────────────────────────
    AUTH_ACCESS_TOKEN_TTL: positiveIntString,
    AUTH_REFRESH_TOKEN_TTL: positiveIntString,
    AUTH_WEBAUTHN_CHALLENGE_TTL: positiveIntString,
    AUTH_MFA_STEP_UP_TTL: positiveIntString,
    AUTH_EMAIL_VERIFICATION_TTL: positiveIntString,

    // ── Auth — Argon2 ──────────────────────────────────────────────────
    AUTH_ARGON2_MEMORY_KIB: positiveIntString,
    AUTH_ARGON2_ITERATIONS: positiveIntString,
    AUTH_ARGON2_PARALLELISM: positiveIntString,

    // ── Auth — TOTP / WebAuthn ─────────────────────────────────────────
    AUTH_TOTP_ISSUER: optionalString,
    AUTH_WEBAUTHN_ORIGIN: optionalString,
    AUTH_WEBAUTHN_RP_ID: optionalString,
    AUTH_WEBAUTHN_RP_NAME: optionalString,

    // ── Auth — Superadmin ──────────────────────────────────────────────
    SUPERADMIN_EMAIL: optionalString,
    SUPERADMIN_PASSWORD: optionalString,
    SUPERADMIN_LOGIN_ALIASES: optionalString,

    // ── Auth — Email validation ────────────────────────────────────────
    AUTH_DISPOSABLE_EMAIL_DOMAINS: optionalString,
    AUTH_REQUIRE_MX_VALIDATION: optionalString,

    // ── Security — WAF ─────────────────────────────────────────────────
    WAF_MODE: optionalString,
    WAF_ANOMALY_THRESHOLD: positiveIntString,

    // ── Security — captcha ─────────────────────────────────────────────
    HCAPTCHA_SECRET_KEY: optionalString,

    // ── Security — rate limiting ───────────────────────────────────────
    RATE_LIMIT_STORE: optionalString,

    // ── Security — alerts ──────────────────────────────────────────────
    SECURITY_ALERT_WEBHOOK_URL: optionalString,

    // ── GDPR ───────────────────────────────────────────────────────────
    GDPR_DPO_EMAIL: optionalEmail,

    // ── Email / SMTP ───────────────────────────────────────────────────
    SMTP_HOST: optionalString,
    SMTP_PORT: positiveIntString,
    SMTP_USER: optionalString,
    SMTP_PASS: optionalString,
    SMTP_FROM: optionalString,
    CONTACT_EMAIL: optionalString,

    // ── Payments ───────────────────────────────────────────────────────
    STRIPE_SECRET_KEY: optionalString,

    // ── Redis / Cache ──────────────────────────────────────────────────
    REDIS_URL: optionalString,
    KV_URL: optionalString,
    UPSTASH_REDIS_REST_URL: optionalString,
    UPSTASH_REDIS_REST_TOKEN: optionalString,

    // ── R2 / Object Storage ────────────────────────────────────────────
    R2_ACCOUNT_ID: optionalString,
    R2_ACCESS_KEY_ID: optionalString,
    R2_SECRET_ACCESS_KEY: optionalString,
    R2_BUCKET: optionalString,
    R2_PUBLIC_URL: optionalString,

    // ── AI ─────────────────────────────────────────────────────────────
    HF_TOKEN: optionalString,
    HF_TOKENS: optionalString,
    HUGGINGFACE_API_KEY: optionalString,
    HUGGINGFACE_API_KEYS: optionalString,

    // ── Google Maps ────────────────────────────────────────────────────
    GOOGLE_MAPS_API_KEY: optionalString,

    // ── Sentry ─────────────────────────────────────────────────────────
    SENTRY_DSN: optionalString,

    // ── Vercel ─────────────────────────────────────────────────────────
    VERCEL: optionalString,
    VERCEL_URL: optionalString,
    VERCEL_GIT_COMMIT_SHA: optionalString,
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

// ---------------------------------------------------------------------------
// Production-specific assertions (run after Zod parse succeeds)
// ---------------------------------------------------------------------------

interface ValidationIssue {
    severity: 'error' | 'warning';
    message: string;
}

function runProductionAssertions(env: ServerEnv): ValidationIssue[] {
    const issues: ValidationIssue[] = [];
    const isProduction = env.NODE_ENV === 'production';

    // --- At least one DB connection must exist ---
    const hasDbUrl = !!(
        env.DATABASE_URL ||
        env.data_DATABASE_URL ||
        env.POSTGRES_URL ||
        env.data_POSTGRES_URL
    );
    if (!hasDbUrl) {
        issues.push({
            severity: 'error',
            message: 'No database connection string configured (DATABASE_URL / POSTGRES_URL).',
        });
    }

    // --- JWT_SECRET strength ---
    if (!env.JWT_SECRET?.trim()) {
        issues.push({
            severity: isProduction ? 'error' : 'warning',
            message: 'JWT_SECRET is not set.',
        });
    } else if (env.JWT_SECRET.trim().length < 32) {
        issues.push({
            severity: isProduction ? 'error' : 'warning',
            message: `JWT_SECRET must be at least 32 characters (current: ${env.JWT_SECRET.trim().length}).`,
        });
    }

    // --- AUTH_ENCRYPTION_KEY strength ---
    if (env.AUTH_ENCRYPTION_KEY && env.AUTH_ENCRYPTION_KEY.trim().length < 32) {
        issues.push({
            severity: isProduction ? 'error' : 'warning',
            message: `AUTH_ENCRYPTION_KEY must be at least 32 characters (current: ${env.AUTH_ENCRYPTION_KEY.trim().length}).`,
        });
    }

    // --- GDPR contact email ---
    // Prefer dedicated DPO address, but accept CONTACT_EMAIL as a temporary
    // operational fallback to avoid full startup outage on non-runtime config.
    if (isProduction && !env.GDPR_DPO_EMAIL) {
        if (env.CONTACT_EMAIL) {
            issues.push({
                severity: 'warning',
                message:
                    'GDPR_DPO_EMAIL is not set in production; using CONTACT_EMAIL as temporary fallback. Set GDPR_DPO_EMAIL explicitly.',
            });
        } else {
            issues.push({
                severity: 'error',
                message:
                    'GDPR_DPO_EMAIL is required in production (or provide CONTACT_EMAIL as fallback contact).',
            });
        }
    }

    return issues;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

type GlobalEnvState = typeof globalThis & {
    __amcEnvValidated?: boolean;
    __amcParsedEnv?: ServerEnv;
};

/**
 * Validate all critical environment variables.
 *
 * - In **production** the function throws on any error-level issue so the
 *   process fails fast before serving traffic.
 * - In **development / test** error-level issues are logged as warnings and
 *   the app continues (to avoid blocking DX when only a subset of services
 *   is running locally).
 *
 * Call once at startup (e.g. from `instrumentation.ts`).
 */
export function validateEnv(): ServerEnv {
    const g = globalThis as GlobalEnvState;
    if (g.__amcEnvValidated && g.__amcParsedEnv) {
        return g.__amcParsedEnv;
    }

    const isProduction = process.env.NODE_ENV === 'production';

    // --- Zod structural parse ---
    const result = serverEnvSchema.safeParse(process.env);

    if (!result.success) {
        const formatted = result.error.issues
            .map((i) => `  • ${i.path.join('.')}: ${i.message}`)
            .join('\n');

        const msg = `Environment validation failed:\n${formatted}`;

        if (isProduction) {
            throw new Error(msg);
        }

        log.warn(msg, { route: 'env-validation' });

        // In dev, still proceed with a partial env object
        g.__amcEnvValidated = true;
        g.__amcParsedEnv = process.env as unknown as ServerEnv;
        return g.__amcParsedEnv;
    }

    // --- Semantic / production assertions ---
    const issues = runProductionAssertions(result.data);

    const errors = issues.filter((i) => i.severity === 'error');
    const warnings = issues.filter((i) => i.severity === 'warning');

    for (const w of warnings) {
        log.warn(`[env] ${w.message}`, { route: 'env-validation' });
    }

    if (errors.length > 0) {
        const errorMsg = errors.map((e) => `  • ${e.message}`).join('\n');

        if (isProduction) {
            throw new Error(`Production environment validation failed:\n${errorMsg}`);
        }

        log.warn(`Environment issues (non-blocking in ${process.env.NODE_ENV}):\n${errorMsg}`, {
            route: 'env-validation',
        });
    }

    g.__amcEnvValidated = true;
    g.__amcParsedEnv = result.data;
    return result.data;
}

/**
 * Access the validated environment.  Falls back to `process.env` if
 * `validateEnv()` has not yet been called (should not happen in normal flow).
 */
export function getEnv(): ServerEnv {
    const g = globalThis as GlobalEnvState;
    return g.__amcParsedEnv ?? (process.env as unknown as ServerEnv);
}
