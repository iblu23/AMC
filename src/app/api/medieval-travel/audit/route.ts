import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/db/drizzle';
import { withErrorHandling } from '../../../../../lib/withErrorHandling';
import { requireAdmin } from '@/app/api/patient-content/auth';
import { auditFilterSchema, mapAuditRow } from '@/domains/medieval-travel';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const GET = withErrorHandling(
    async (request: NextRequest) => {
        const auth = await requireAdmin(request);
        if (!auth.allowed) return auth.response;

        const parsed = auditFilterSchema.parse({
            entityType: request.nextUrl.searchParams.get('entityType') ?? undefined,
            operation: request.nextUrl.searchParams.get('operation') ?? undefined,
            userId: request.nextUrl.searchParams.get('userId') ?? undefined,
            from: request.nextUrl.searchParams.get('from') ?? undefined,
            to: request.nextUrl.searchParams.get('to') ?? undefined,
            search: request.nextUrl.searchParams.get('search') ?? undefined,
            limit: request.nextUrl.searchParams.get('limit') ?? undefined,
            offset: request.nextUrl.searchParams.get('offset') ?? undefined,
        });

        const where: string[] = [];
        const values: unknown[] = [];
        let placeholder = 1;

        if (parsed.entityType) {
            where.push(`entity_type = $${placeholder++}`);
            values.push(parsed.entityType);
        }

        if (parsed.operation) {
            where.push(`operation = $${placeholder++}::audit_operation`);
            values.push(parsed.operation);
        }

        if (parsed.userId) {
            where.push(`actor_admin_user_id = $${placeholder++}`);
            values.push(parsed.userId);
        }

        if (parsed.from) {
            where.push(`occurred_at >= $${placeholder++}`);
            values.push(parsed.from);
        }

        if (parsed.to) {
            where.push(`occurred_at <= $${placeholder++}`);
            values.push(parsed.to);
        }

        if (parsed.search) {
            where.push(
                `(actor_email ILIKE $${placeholder} OR actor_role ILIKE $${placeholder} OR ip_address ILIKE $${placeholder})`
            );
            values.push(`%${parsed.search}%`);
            placeholder += 1;
        }

        const whereClause = where.length ? `WHERE ${where.join(' AND ')}` : '';

        const listSql = `
            SELECT *
            FROM medieval_travel_audit_log
            ${whereClause}
            ORDER BY occurred_at DESC, id DESC
            LIMIT $${placeholder} OFFSET $${placeholder + 1}
        `;
        const countSql = `SELECT COUNT(*)::int AS total FROM medieval_travel_audit_log ${whereClause}`;

        const listParams = [...values, parsed.limit, parsed.offset];

        const [rowsResult, countResult] = await Promise.all([
            query<Record<string, unknown>>(listSql, listParams),
            query<{ total: number }>(countSql, values),
        ]);

        return NextResponse.json({
            success: true,
            data: rowsResult.rows.map((row) => mapAuditRow(row)),
            meta: {
                total: countResult.rows[0]?.total ?? 0,
                limit: parsed.limit,
                offset: parsed.offset,
            },
        });
    },
    { route: '/api/medieval-travel/audit' }
);
