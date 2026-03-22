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
    if (
        getConnectionSslMode(connectionString) ||
        isLocalDatabaseConnectionString(connectionString)
    ) {
        return connectionString;
    }

    return `${connectionString}${connectionString.includes('?') ? '&' : '?'}sslmode=require`;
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
