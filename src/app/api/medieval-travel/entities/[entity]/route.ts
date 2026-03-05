import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/db/drizzle';
import { withErrorHandling } from '../../../../../../lib/withErrorHandling';
import {
    listEntityQuerySchema,
    medievalEntityTypeSchema,
    entityPayloadSchema,
    toAuditInsertRecord,
} from '@/domains/medieval-travel';
import { requireAdmin } from '@/app/api/patient-content/auth';
import { ENTITY_CONFIG } from '../../_lib/config';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function getIpAddress(request: NextRequest): string | null {
    const forwardedFor = request.headers.get('x-forwarded-for');
    if (!forwardedFor) return null;
    return forwardedFor.split(',')[0]?.trim() || null;
}

function getSessionMetadata(request: NextRequest) {
    return {
        sessionId: request.headers.get('x-session-id') ?? undefined,
        userAgent: request.headers.get('user-agent') ?? undefined,
        requestId: request.headers.get('x-request-id') ?? undefined,
        locale: request.headers.get('x-locale') ?? undefined,
    };
}

async function writeAuditEvent(params: {
    entityType: keyof typeof ENTITY_CONFIG;
    entityId: number;
    operation: 'create' | 'read' | 'update' | 'delete';
    admin: { id: number; email: string; role: string };
    request: NextRequest;
    beforeState?: Record<string, unknown> | null;
    afterState?: Record<string, unknown> | null;
}) {
    const auditRecord = toAuditInsertRecord({
        entityType: params.entityType,
        entityId: params.entityId,
        operation: params.operation,
        actorAdminUserId: params.admin.id,
        actorEmail: params.admin.email,
        actorRole: params.admin.role,
        ipAddress: getIpAddress(params.request),
        beforeState: params.beforeState,
        afterState: params.afterState,
        sessionMetadata: getSessionMetadata(params.request),
    });

    await query(
        `INSERT INTO medieval_travel_audit_log
            (entity_type, entity_id, operation, actor_admin_user_id, actor_email, actor_role, ip_address, before_state, after_state, state_diff, session_metadata, occurred_at)
         VALUES ($1, $2, $3::audit_operation, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
        [
            auditRecord.entityType,
            auditRecord.entityId,
            auditRecord.operation,
            auditRecord.actorAdminUserId,
            auditRecord.actorEmail,
            auditRecord.actorRole,
            auditRecord.ipAddress,
            auditRecord.beforeState ? JSON.stringify(auditRecord.beforeState) : null,
            auditRecord.afterState ? JSON.stringify(auditRecord.afterState) : null,
            JSON.stringify(auditRecord.stateDiff),
            JSON.stringify(auditRecord.sessionMetadata),
            auditRecord.occurredAt,
        ]
    );
}

export const GET = withErrorHandling(
    async (request: NextRequest, { params }: { params: Promise<{ entity: string }> }) => {
        const auth = await requireAdmin(request);
        if (!auth.allowed) return auth.response;

        const { entity: entityParam } = await params;
        const entityType = medievalEntityTypeSchema.parse(entityParam);
        const entity = ENTITY_CONFIG[entityType];

        const parsedQuery = listEntityQuerySchema.parse({
            limit: request.nextUrl.searchParams.get('limit') ?? undefined,
            offset: request.nextUrl.searchParams.get('offset') ?? undefined,
            q: request.nextUrl.searchParams.get('q') ?? undefined,
        });

        const values: unknown[] = [];
        let placeholder = 1;
        let whereClause = '';

        if (parsedQuery.q) {
            const searchConditions = entity.searchableColumns
                .map((column) => `${column}::text ILIKE $${placeholder}`)
                .join(' OR ');
            values.push(`%${parsedQuery.q}%`);
            whereClause = `WHERE (${searchConditions})`;
            placeholder += 1;
        }

        const listSql = `SELECT * FROM ${entity.tableName} ${whereClause} ORDER BY id DESC LIMIT $${placeholder} OFFSET $${
            placeholder + 1
        }`;
        const countSql = `SELECT COUNT(*)::int AS total FROM ${entity.tableName} ${whereClause}`;

        const listValues = [...values, parsedQuery.limit, parsedQuery.offset];
        const [rowsResult, countResult] = await Promise.all([
            query<Record<string, unknown>>(listSql, listValues),
            query<{ total: number }>(countSql, values),
        ]);

        await writeAuditEvent({
            entityType,
            entityId: 0,
            operation: 'read',
            admin: auth.user,
            request,
            beforeState: null,
            afterState: {
                action: 'list',
                total: countResult.rows[0]?.total ?? 0,
                query: parsedQuery,
            },
        });

        return NextResponse.json({
            success: true,
            data: rowsResult.rows,
            meta: {
                total: countResult.rows[0]?.total ?? 0,
                limit: parsedQuery.limit,
                offset: parsedQuery.offset,
            },
        });
    },
    { route: '/api/medieval-travel/entities/[entity]' }
);

export const POST = withErrorHandling(
    async (request: NextRequest, { params }: { params: Promise<{ entity: string }> }) => {
        const auth = await requireAdmin(request);
        if (!auth.allowed) return auth.response;

        const { entity: entityParam } = await params;
        const entityType = medievalEntityTypeSchema.parse(entityParam);
        const entity = ENTITY_CONFIG[entityType];

        const body = entityPayloadSchema.parse(await request.json());
        const inputEntries = Object.entries(body.payload).filter(([key]) =>
            entity.editableColumns.includes(key)
        );

        if (inputEntries.length === 0) {
            return NextResponse.json(
                { success: false, error: 'No editable fields were provided.' },
                { status: 400 }
            );
        }

        const columnList = inputEntries.map(([key]) => key);
        const placeholders = inputEntries.map((_, idx) => `$${idx + 1}`).join(', ');
        const values = inputEntries.map(([, value]) =>
            typeof value === 'object' && value !== null ? JSON.stringify(value) : value
        );

        const sql = `INSERT INTO ${entity.tableName} (${columnList.join(', ')}) VALUES (${placeholders}) RETURNING *`;
        const inserted = await query<Record<string, unknown>>(sql, values);
        const row = inserted.rows[0];

        await writeAuditEvent({
            entityType,
            entityId: Number(row.id),
            operation: 'create',
            admin: auth.user,
            request,
            beforeState: null,
            afterState: row,
        });

        return NextResponse.json({ success: true, data: row }, { status: 201 });
    },
    { route: '/api/medieval-travel/entities/[entity]' }
);
