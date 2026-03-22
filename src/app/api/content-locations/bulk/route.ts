import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/db/drizzle';
import { requireAdmin } from '@/app/api/patient-content/auth';
import { log } from '@/lib/logger';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type BulkAction = 'publish' | 'unpublish' | 'delete' | 'restore' | 'permanent_delete';

interface BulkBody {
    action: BulkAction;
    ids: number[];
}

const VALID_ACTIONS: BulkAction[] = [
    'publish',
    'unpublish',
    'delete',
    'restore',
    'permanent_delete',
];

async function POSTHandler(request: NextRequest) {
    const requestId = request.headers.get('x-request-id') ?? crypto.randomUUID();
    const auth = await requireAdmin(request);
    if (!auth.allowed) return auth.response;

    const body: BulkBody = await request.json();

    if (!body.action || !VALID_ACTIONS.includes(body.action)) {
        return NextResponse.json(
            {
                success: false,
                error: `Invalid action. Must be one of: ${VALID_ACTIONS.join(', ')}`,
            },
            { status: 400, headers: { 'x-request-id': requestId } }
        );
    }

    if (!Array.isArray(body.ids) || body.ids.length === 0) {
        return NextResponse.json(
            { success: false, error: 'ids must be a non-empty array' },
            { status: 400, headers: { 'x-request-id': requestId } }
        );
    }

    if (body.ids.length > 500) {
        return NextResponse.json(
            { success: false, error: 'Maximum 500 items per bulk operation' },
            { status: 400, headers: { 'x-request-id': requestId } }
        );
    }

    // Only superadmin can permanent delete
    if (body.action === 'permanent_delete' && auth.user.role !== 'superadmin') {
        return NextResponse.json(
            { success: false, error: 'Only superadmin can permanently delete' },
            { status: 403, headers: { 'x-request-id': requestId } }
        );
    }

    const idPlaceholders = body.ids.map((_, i) => `$${i + 1}`).join(',');
    let affected = 0;

    switch (body.action) {
        case 'publish': {
            const result = await query(
                `UPDATE content_locations SET is_published = 1, published_at = NOW(), published_by = $${body.ids.length + 1}, updated_at = NOW()
                 WHERE id IN (${idPlaceholders}) AND is_deleted = 0`,
                [...body.ids, auth.user.id]
            );
            affected = result.rowCount ?? 0;
            break;
        }
        case 'unpublish': {
            const result = await query(
                `UPDATE content_locations SET is_published = 0, updated_at = NOW()
                 WHERE id IN (${idPlaceholders}) AND is_deleted = 0`,
                body.ids
            );
            affected = result.rowCount ?? 0;
            break;
        }
        case 'delete': {
            const result = await query(
                `UPDATE content_locations SET is_deleted = 1, deleted_at = NOW(), deleted_by = $${body.ids.length + 1}, updated_at = NOW()
                 WHERE id IN (${idPlaceholders}) AND is_deleted = 0`,
                [...body.ids, auth.user.id]
            );
            affected = result.rowCount ?? 0;
            break;
        }
        case 'restore': {
            const result = await query(
                `UPDATE content_locations SET is_deleted = 0, deleted_at = NULL, deleted_by = NULL, updated_at = NOW()
                 WHERE id IN (${idPlaceholders}) AND is_deleted = 1`,
                body.ids
            );
            affected = result.rowCount ?? 0;
            break;
        }
        case 'permanent_delete': {
            const result = await query(
                `DELETE FROM content_locations WHERE id IN (${idPlaceholders})`,
                body.ids
            );
            affected = result.rowCount ?? 0;
            break;
        }
    }

    log.info('Bulk content location operation', {
        requestId,
        adminId: auth.user.id,
        action: body.action,
        requestedCount: body.ids.length,
        affectedCount: affected,
    });

    return NextResponse.json(
        { success: true, data: { action: body.action, requested: body.ids.length, affected } },
        { headers: { 'x-request-id': requestId } }
    );
}

export const POST = withErrorHandling(POSTHandler, { route: '/api/content-locations/bulk' });
