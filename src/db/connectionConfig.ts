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
