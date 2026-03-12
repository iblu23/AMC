import { NextRequest, NextResponse } from 'next/server';
import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { query } from '@/db/drizzle';
import { withErrorHandling } from '../../../../../lib/withErrorHandling';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const REQUIRED_FX_TABLES = ['exchange_rates', 'exchange_rate_settings', 'exchange_rate_audit_log'];

export const GET = withErrorHandling(
    async (request: NextRequest) => {
        const isProduction = process.env.NODE_ENV === 'production';
        const jwtSecretConfigured = Boolean(process.env.JWT_SECRET?.trim());

        if (isProduction && !jwtSecretConfigured) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Missing prerequisites',
                    data: {
                        ready: false,
                        checks: {
                            jwtSecret: {
                                ok: false,
                                requiredInProduction: true,
                                configured: false,
                            },
                            database: {
                                ok: null,
                                error: 'Skipped because JWT prerequisite failed',
                            },
                            fxTables: {
                                ok: null,
                                missing: REQUIRED_FX_TABLES,
                                present: [],
                            },
                        },
                        missingPrerequisites: ['JWT_SECRET'],
                        checkedAt: new Date().toISOString(),
                    },
                },
                { status: 503 }
            );
        }

        const auth = await requireAdminRole(request);
        if (!auth.allowed) {
            return auth.response;
        }

        const checks: {
            jwtSecret: { ok: boolean; requiredInProduction: boolean; configured: boolean };
            database: { ok: boolean; error?: string };
            fxTables: { ok: boolean; missing: string[]; present: string[]; error?: string };
        } = {
            jwtSecret: {
                ok: !isProduction || jwtSecretConfigured,
                requiredInProduction: isProduction,
                configured: jwtSecretConfigured,
            },
            database: { ok: true },
            fxTables: { ok: true, missing: [], present: [] },
        };

        const missingPrerequisites: string[] = [];

        try {
            const result = await query<{ table_name: string }>(
                `SELECT table_name
                 FROM information_schema.tables
                 WHERE table_schema = 'public'
                   AND table_name = ANY($1::text[])`,
                [REQUIRED_FX_TABLES]
            );

            const presentSet = new Set(result.rows.map((row) => row.table_name));
            const present = REQUIRED_FX_TABLES.filter((tableName) => presentSet.has(tableName));
            const missing = REQUIRED_FX_TABLES.filter((tableName) => !presentSet.has(tableName));

            checks.fxTables = {
                ok: missing.length === 0,
                missing,
                present,
            };

            if (missing.length > 0) {
                missingPrerequisites.push(...missing.map((name) => `table:${name}`));
            }
        } catch (error) {
            const message = error instanceof Error ? error.message : 'Unknown database error';
            checks.database = { ok: false, error: message };
            checks.fxTables = {
                ok: false,
                missing: [...REQUIRED_FX_TABLES],
                present: [],
                error: message,
            };
            missingPrerequisites.push('database:connection_or_query_failed');
        }

        if (!checks.jwtSecret.ok) {
            missingPrerequisites.push('JWT_SECRET');
        }

        const ready = checks.jwtSecret.ok && checks.database.ok && checks.fxTables.ok;

        return NextResponse.json(
            {
                success: ready,
                data: {
                    ready,
                    checks,
                    missingPrerequisites,
                    checkedAt: new Date().toISOString(),
                },
                error: ready ? undefined : 'Missing prerequisites',
            },
            { status: ready ? 200 : 503 }
        );
    },
    { route: '/api/dashboard/prerequisites' }
);

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
