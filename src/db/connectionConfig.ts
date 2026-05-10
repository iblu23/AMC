import type { PoolConfig } from 'pg';

type SupportedSslMode = 'disable' | 'prefer' | 'require' | 'verify-ca' | 'verify-full';

const LOCAL_DATABASE_HOSTS = new Set(['localhost', '127.0.0.1', '::1']);

function parseConnectionString(connectionString: string): URL | null {
    try {
        return new URL(connectionString);
    } catch {
        return null;
    }
}

function hasLibpqCompatibilityFlag(connectionString: string): boolean {
    const parsed = parseConnectionString(connectionString);
    return parsed?.searchParams.get('uselibpqcompat') === 'true';
}

export function getConnectionSslMode(connectionString: string): SupportedSslMode | null {
    const parsed = parseConnectionString(connectionString);
    const rawMode = parsed?.searchParams.get('sslmode')?.toLowerCase();

    if (
        rawMode === 'disable' ||
        rawMode === 'prefer' ||
        rawMode === 'require' ||
        rawMode === 'verify-ca' ||
        rawMode === 'verify-full'
    ) {
        return rawMode;
    }

    return null;
}

export function isLocalDatabaseConnectionString(connectionString: string): boolean {
    const parsed = parseConnectionString(connectionString);
    if (!parsed) {
        return false;
    }

    return LOCAL_DATABASE_HOSTS.has(parsed.hostname);
}

/**
 * Non-secret hint for readiness probes: whether DATABASE_URL points at a typical
 * Neon pooler hostname (`…-pooler…`) — serverless should prefer pooler endpoints.
 */
/** Parsed hostname from a Postgres URL, or null if invalid (never throws). */
export function getConnectionHostname(connectionString: string | undefined): string | null {
    if (!connectionString?.trim()) return null;
    try {
        const parsed = parseConnectionString(connectionString.trim());
        return parsed?.hostname?.toLowerCase() ?? null;
    } catch {
        return null;
    }
}

export function getDatabasePoolerConnectionHint(connectionString: string | undefined): {
    likelyPooler: boolean;
    detail: 'likely-pooler-hostname' | 'direct-or-unknown' | 'missing-url';
} {
    if (!connectionString?.trim()) {
        return { likelyPooler: false, detail: 'missing-url' };
    }

    const parsed = parseConnectionString(connectionString.trim());
    if (!parsed?.hostname) {
        return { likelyPooler: false, detail: 'missing-url' };
    }

    const host = parsed.hostname.toLowerCase();
    const likelyPooler = host.includes('pooler');

    return {
        likelyPooler,
        detail: likelyPooler ? 'likely-pooler-hostname' : 'direct-or-unknown',
    };
}

export function normalizeDatabaseConnectionString(connectionString: string): string {
    if (isLocalDatabaseConnectionString(connectionString)) {
        return connectionString;
    }

    const sslMode = getConnectionSslMode(connectionString);
    if (!sslMode) {
        const separator = connectionString.includes('?') ? '&' : '?';
        return `${connectionString}${separator}uselibpqcompat=true&sslmode=require`;
    }

    if (
        sslMode === 'disable' ||
        sslMode === 'verify-full' ||
        hasLibpqCompatibilityFlag(connectionString)
    ) {
        return connectionString;
    }

    return `${connectionString}&uselibpqcompat=true`;
}

export function resolveDatabaseSslConfig(connectionString: string): PoolConfig['ssl'] {
    const sslMode =
        getConnectionSslMode(connectionString) ??
        (isLocalDatabaseConnectionString(connectionString) ? 'disable' : 'require');

    if (sslMode === 'disable') {
        return false;
    }

    if (sslMode === 'verify-ca' || sslMode === 'verify-full') {
        return { rejectUnauthorized: true };
    }

    return { rejectUnauthorized: false };
}
