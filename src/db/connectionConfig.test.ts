import { describe, expect, it } from 'vitest';
import {
    getConnectionSslMode,
    isLocalDatabaseConnectionString,
    normalizeDatabaseConnectionString,
    resolveDatabaseSslConfig,
} from './connectionConfig';

describe('database connection config', () => {
    it('defaults managed urls without sslmode to libpq-compatible require without strict verification', () => {
        const connectionString = 'postgres://user:pass@ep-quiet-sky.us-east-1.aws.neon.tech/amc';

        expect(normalizeDatabaseConnectionString(connectionString)).toBe(
            `${connectionString}?uselibpqcompat=true&sslmode=require`
        );
        expect(resolveDatabaseSslConfig(connectionString)).toEqual({ rejectUnauthorized: false });
    });

    it('adds libpq compatibility to explicit require mode', () => {
        const connectionString =
            'postgres://user:pass@ep-quiet-sky.us-east-1.aws.neon.tech/amc?sslmode=require';

        expect(getConnectionSslMode(connectionString)).toBe('require');
        expect(normalizeDatabaseConnectionString(connectionString)).toBe(
            `${connectionString}&uselibpqcompat=true`
        );
        expect(resolveDatabaseSslConfig(connectionString)).toEqual({ rejectUnauthorized: false });
    });

    it('adds libpq compatibility to explicit prefer mode', () => {
        const connectionString =
            'postgres://user:pass@ep-quiet-sky.us-east-1.aws.neon.tech/amc?sslmode=prefer';

        expect(normalizeDatabaseConnectionString(connectionString)).toBe(
            `${connectionString}&uselibpqcompat=true`
        );
        expect(resolveDatabaseSslConfig(connectionString)).toEqual({ rejectUnauthorized: false });
    });

    it('keeps strict verification when verify-full is explicitly requested', () => {
        const connectionString =
            'postgres://user:pass@ep-quiet-sky.us-east-1.aws.neon.tech/amc?sslmode=verify-full';

        expect(getConnectionSslMode(connectionString)).toBe('verify-full');
        expect(normalizeDatabaseConnectionString(connectionString)).toBe(connectionString);
        expect(resolveDatabaseSslConfig(connectionString)).toEqual({ rejectUnauthorized: true });
    });

    it('preserves an existing libpq compatibility flag', () => {
        const connectionString =
            'postgres://user:pass@ep-quiet-sky.us-east-1.aws.neon.tech/amc?uselibpqcompat=true&sslmode=require';

        expect(normalizeDatabaseConnectionString(connectionString)).toBe(connectionString);
    });

    it('does not force ssl for localhost connections', () => {
        const connectionString = 'postgres://postgres:postgres@localhost:5432/amc';

        expect(isLocalDatabaseConnectionString(connectionString)).toBe(true);
        expect(normalizeDatabaseConnectionString(connectionString)).toBe(connectionString);
        expect(resolveDatabaseSslConfig(connectionString)).toBe(false);
    });
});
