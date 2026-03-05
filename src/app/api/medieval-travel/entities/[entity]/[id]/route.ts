import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/db/drizzle';
import { withErrorHandling } from '../../../../../../../lib/withErrorHandling';
import {
    medievalEntityTypeSchema,
    entityPayloadSchema,
    toAuditInsertRecord,
} from '@/domains/medieval-travel';
import { requireAdmin } from '@/app/api/patient-content/auth';
import { ENTITY_CONFIG } from '../../../_lib/config';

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
    async (
        request: NextRequest,
        { params }: { params: Promise<{ entity: string; id: string }> }
    ) => {
        const auth = await requireAdmin(request);
        if (!auth.allowed) return auth.response;

        const { entity: entityParam, id } = await params;
        const entityType = medievalEntityTypeSchema.parse(entityParam);
        const entity = ENTITY_CONFIG[entityType];
        const numericId = Number(id);

        if (!Number.isInteger(numericId) || numericId <= 0) {
            return NextResponse.json({ success: false, error: 'Invalid id' }, { status: 400 });
        }

        const result = await query<Record<string, unknown>>(
            `SELECT * FROM ${entity.tableName} WHERE id = $1 LIMIT 1`,
            [numericId]
        );

        if (result.rows.length === 0) {
            return NextResponse.json(
                { success: false, error: 'Record not found' },
                { status: 404 }
            );
        }

        await writeAuditEvent({
            entityType,
            entityId: numericId,
            operation: 'read',
            admin: auth.user,
            request,
            beforeState: null,
            afterState: result.rows[0],
        });

        return NextResponse.json({ success: true, data: result.rows[0] });
    },
    { route: '/api/medieval-travel/entities/[entity]/[id]' }
);

export const PUT = withErrorHandling(
    async (
        request: NextRequest,
        { params }: { params: Promise<{ entity: string; id: string }> }
    ) => {
        const auth = await requireAdmin(request);
        if (!auth.allowed) return auth.response;

        const { entity: entityParam, id } = await params;
        const entityType = medievalEntityTypeSchema.parse(entityParam);
        const entity = ENTITY_CONFIG[entityType];
        const numericId = Number(id);

        if (!Number.isInteger(numericId) || numericId <= 0) {
            return NextResponse.json({ success: false, error: 'Invalid id' }, { status: 400 });
        }

        const beforeResult = await query<Record<string, unknown>>(
            `SELECT * FROM ${entity.tableName} WHERE id = $1 LIMIT 1`,
            [numericId]
        );

        if (beforeResult.rows.length === 0) {
            return NextResponse.json(
                { success: false, error: 'Record not found' },
                { status: 404 }
            );
        }

        const body = entityPayloadSchema.parse(await request.json());
        const updates = Object.entries(body.payload).filter(([key]) =>
            entity.editableColumns.includes(key)
        );

        if (updates.length === 0) {
            return NextResponse.json(
                { success: false, error: 'No editable fields were provided.' },
                { status: 400 }
            );
        }

        const setClauses = updates.map(([key], idx) => `${key} = $${idx + 1}`);
        const values = updates.map(([, value]) =>
            typeof value === 'object' && value !== null ? JSON.stringify(value) : value
        );

        setClauses.push(`updated_at = NOW()`);
        values.push(numericId);

        const updatedResult = await query<Record<string, unknown>>(
            `UPDATE ${entity.tableName} SET ${setClauses.join(', ')} WHERE id = $${values.length} RETURNING *`,
            values
        );

        await writeAuditEvent({
            entityType,
            entityId: numericId,
            operation: 'update',
            admin: auth.user,
            request,
            beforeState: beforeResult.rows[0],
            afterState: updatedResult.rows[0],
        });

        return NextResponse.json({ success: true, data: updatedResult.rows[0] });
    },
    { route: '/api/medieval-travel/entities/[entity]/[id]' }
);

export const DELETE = withErrorHandling(
    async (
        request: NextRequest,
        { params }: { params: Promise<{ entity: string; id: string }> }
    ) => {
        const auth = await requireAdmin(request);
        if (!auth.allowed) return auth.response;

        const { entity: entityParam, id } = await params;
        const entityType = medievalEntityTypeSchema.parse(entityParam);
        const entity = ENTITY_CONFIG[entityType];
        const numericId = Number(id);

        if (!Number.isInteger(numericId) || numericId <= 0) {
            return NextResponse.json({ success: false, error: 'Invalid id' }, { status: 400 });
        }

        const beforeResult = await query<Record<string, unknown>>(
            `SELECT * FROM ${entity.tableName} WHERE id = $1 LIMIT 1`,
            [numericId]
        );

        if (beforeResult.rows.length === 0) {
            return NextResponse.json(
                { success: false, error: 'Record not found' },
                { status: 404 }
            );
        }

        await query(`DELETE FROM ${entity.tableName} WHERE id = $1`, [numericId]);

        await writeAuditEvent({
            entityType,
            entityId: numericId,
            operation: 'delete',
            admin: auth.user,
            request,
            beforeState: beforeResult.rows[0],
            afterState: null,
        });

        return NextResponse.json({ success: true, data: { deleted: true, id: numericId } });
    },
    { route: '/api/medieval-travel/entities/[entity]/[id]' }
);
