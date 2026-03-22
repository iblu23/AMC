import { describe, expect, it } from 'vitest';
import {
    getConnectionSslMode,
    isLocalDatabaseConnectionString,
    normalizeDatabaseConnectionString,
    resolveDatabaseSslConfig,
} from './connectionConfig';

describe('database connection config', () => {
    it('defaults managed urls without sslmode to require without strict verification', () => {
        const connectionString = 'postgres://user:pass@ep-quiet-sky.us-east-1.aws.neon.tech/amc';

        expect(normalizeDatabaseConnectionString(connectionString)).toBe(
            `${connectionString}?sslmode=require`
        );
        expect(resolveDatabaseSslConfig(connectionString)).toEqual({ rejectUnauthorized: false });
    });

    it('preserves explicit require mode without upgrading to verify-full', () => {
        const connectionString =
            'postgres://user:pass@ep-quiet-sky.us-east-1.aws.neon.tech/amc?sslmode=require';

        expect(getConnectionSslMode(connectionString)).toBe('require');
        expect(normalizeDatabaseConnectionString(connectionString)).toBe(connectionString);
        expect(resolveDatabaseSslConfig(connectionString)).toEqual({ rejectUnauthorized: false });
    });

    it('keeps strict verification when verify-full is explicitly requested', () => {
        const connectionString =
            'postgres://user:pass@ep-quiet-sky.us-east-1.aws.neon.tech/amc?sslmode=verify-full';

        expect(getConnectionSslMode(connectionString)).toBe('verify-full');
        expect(resolveDatabaseSslConfig(connectionString)).toEqual({ rejectUnauthorized: true });
    });

    it('does not force ssl for localhost connections', () => {
        const connectionString = 'postgres://postgres:postgres@localhost:5432/amc';

        expect(isLocalDatabaseConnectionString(connectionString)).toBe(true);
        expect(normalizeDatabaseConnectionString(connectionString)).toBe(connectionString);
        expect(resolveDatabaseSslConfig(connectionString)).toBe(false);
    });
});
