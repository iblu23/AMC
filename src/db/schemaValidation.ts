import { query } from './drizzle';
import { log } from '@/lib/logger';

/**
 * Schema-strict mode feature flag.
 *
 * When enabled (default), the application assumes all database columns follow
 * the canonical snake_case naming convention defined in src/db/schema.ts.
 * Fallback branches that try camelCase column names are disabled.
 *
 * Set SCHEMA_STRICT_MODE=false to temporarily re-enable legacy fallbacks
 * if a rollback is needed before the migration has run.
 */
export function isSchemaStrictMode(): boolean {
    const envValue = process.env.SCHEMA_STRICT_MODE;
    if (envValue === undefined || envValue === '') return true;
    return envValue.toLowerCase() !== 'false' && envValue !== '0';
}

/** Expected snake_case columns for admin_users (subset used by auth). */
const ADMIN_USERS_REQUIRED_COLUMNS = [
    'id',
    'email',
    'name',
    'role',
    'password_hash',
    'is_active',
    'failed_login_attempts',
    'last_failed_login_at',
    'locked_until',
    'totp_enabled',
    'totp_secret_encrypted',
    'backup_codes_encrypted',
    'is_email_verified',
    'email_verified_at',
    'last_login_ip',
    'last_login_fingerprint',
    'last_login',
    'created_at',
    'updated_at',
] as const;

type SchemaValidationResult = {
    valid: boolean;
    missingColumns: string[];
    camelCaseColumns: string[];
};

/**
 * Validates that admin_users table has the expected snake_case schema.
 * Call once at application startup (e.g. in a health-check or middleware init).
 * Results are cached after first call.
 */
let cachedResult: SchemaValidationResult | null = null;

export async function validateAdminUsersSchema(): Promise<SchemaValidationResult> {
    if (cachedResult) return cachedResult;

    try {
        const { rows } = await query<{ column_name: string }>(
            `SELECT column_name
             FROM information_schema.columns
             WHERE table_name = 'admin_users'
               AND table_schema = 'public'
             ORDER BY ordinal_position`
        );

        const existingColumns = new Set(rows.map((r) => r.column_name));

        const missingColumns = ADMIN_USERS_REQUIRED_COLUMNS.filter(
            (col) => !existingColumns.has(col)
        );

        const camelCaseColumns = rows
            .filter((r) => /[A-Z]/.test(r.column_name))
            .map((r) => r.column_name);

        const valid = missingColumns.length === 0 && camelCaseColumns.length === 0;

        cachedResult = { valid, missingColumns, camelCaseColumns };

        if (!valid) {
            log.warn('Schema validation failed for admin_users', {
                route: 'db/schemaValidation',
                missingColumns: missingColumns.join(', ') || 'none',
                camelCaseColumns: camelCaseColumns.join(', ') || 'none',
                schemaStrictMode: isSchemaStrictMode(),
            });
        } else {
            log.info('Schema validation passed for admin_users', {
                route: 'db/schemaValidation',
                columnCount: rows.length,
                schemaStrictMode: isSchemaStrictMode(),
            });
        }

        return cachedResult;
    } catch (error) {
        log.error('Schema validation query failed', {
            route: 'db/schemaValidation',
            error: error instanceof Error ? error.message : String(error),
        });

        return { valid: false, missingColumns: ['(query failed)'], camelCaseColumns: [] };
    }
}

/** Reset the cached validation result (for testing). */
export function resetSchemaValidationCache(): void {
    cachedResult = null;
}
