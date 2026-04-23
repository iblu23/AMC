import { NextRequest } from 'next/server';
import { eq, desc, and } from 'drizzle-orm';
import { sql } from 'drizzle-orm';
import { revalidateTag, revalidatePath } from 'next/cache';

import { requireSuperAdminOnly } from '@/app/api/_lib/adminAuth';
import { db, success, error } from '@/db/drizzle';
import { bulkPendingApprovals, bulkActionLog } from '@/db/schema';
import { log } from '@/lib/logger';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { PAGE_SEO_CACHE_TAG } from '@/lib/pageSeoOverrides.server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-command-center/bulk/approvals';

function invalidateAll() {
    revalidateTag(PAGE_SEO_CACHE_TAG, { expire: 0 });
    revalidateTag('global-seo-config', { expire: 0 });
    try { revalidatePath('/', 'layout'); } catch { /* noop */ }
}

function escapeSqlStr(s: string): string { return s.replace(/'/g, "''"); }
function escapeSqlLike(s: string): string { return s.replace(/[%_']/g, '\\$&'); }

async function GETHandler(request: NextRequest) {
    const auth = await requireSuperAdminOnly(request);
    if (!auth.allowed) return auth.response;

    const statusParam = request.nextUrl.searchParams.get('status') ?? 'pending';

    const rows = await db
        .select()
        .from(bulkPendingApprovals)
        .where(eq(bulkPendingApprovals.status, statusParam))
        .orderBy(desc(bulkPendingApprovals.createdAt))
        .limit(100);

    return success({ approvals: rows });
}

async function POSTHandler(request: NextRequest) {
    const auth = await requireSuperAdminOnly(request);
    if (!auth.allowed) return auth.response;

    let body: unknown;
    try { body = await request.json(); } catch { return error('Invalid JSON', 400); }
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return error('Expected { id, decision, note? }', 400);
    }

    const b = body as Record<string, unknown>;
    const id = Number(b.id);
    if (!id) return error('`id` required', 400);
    const decision = b.decision;
    if (decision !== 'approve' && decision !== 'reject') {
        return error('`decision` must be "approve" or "reject"', 400);
    }

    const [approval] = await db
        .select()
        .from(bulkPendingApprovals)
        .where(and(eq(bulkPendingApprovals.id, id), eq(bulkPendingApprovals.status, 'pending')))
        .limit(1);

    if (!approval) return error('Pending approval not found or already processed', 404);
    if (new Date(approval.expiresAt) < new Date()) {
        await db.update(bulkPendingApprovals)
            .set({ status: 'expired', updatedAt: new Date() })
            .where(eq(bulkPendingApprovals.id, id));
        return error('Approval request has expired', 410);
    }

    const adminId = auth.user.id as number;

    if (decision === 'reject') {
        await db.update(bulkPendingApprovals)
            .set({ status: 'rejected', reviewedBy: adminId, reviewNote: String(b.note ?? ''), updatedAt: new Date() })
            .where(eq(bulkPendingApprovals.id, id));
        log.info('Bulk approval rejected', { route: ROUTE, adminId, approvalId: id });
        return success({ decision: 'rejected', id });
    }

    // Execute the approved action
    const params = approval.params as Record<string, unknown>;
    const action = approval.action;
    let affectedCount = 0;

    try {
        if (action === 'find_replace_titles' || action === 'find_replace_descriptions') {
            const column = action === 'find_replace_titles' ? 'seo_title' : 'seo_description';
            const table = String(approval.entity ?? 'procedures');
            const find = String(params.find ?? '');
            const replace = String(params.replace ?? '');
            const useRegex = Boolean(params.useRegex);

            if (useRegex) {
                await db.execute(sql.raw(
                    `UPDATE ${table} SET ${column} = REGEXP_REPLACE(${column}, '${escapeSqlStr(find)}', '${escapeSqlStr(replace)}', 'g')
                     WHERE ${column} IS NOT NULL AND ${column} ~ '${escapeSqlStr(find)}'`
                ));
            } else {
                await db.execute(sql.raw(
                    `UPDATE ${table} SET ${column} = REPLACE(${column}, '${escapeSqlStr(find)}', '${escapeSqlStr(replace)}')
                     WHERE ${column} LIKE '%${escapeSqlLike(find)}%'`
                ));
            }
            affectedCount = approval.affectedCount;
        }

        invalidateAll();

        await db.insert(bulkActionLog).values({
            action,
            entity: approval.entity,
            params: approval.params as Record<string, unknown>,
            affectedCount,
            dryRun: 0,
            triggeredBy: approval.requestedBy,
            approvedBy: adminId,
        });

        await db.update(bulkPendingApprovals)
            .set({ status: 'approved', reviewedBy: adminId, reviewNote: String(b.note ?? ''), updatedAt: new Date() })
            .where(eq(bulkPendingApprovals.id, id));

        log.info('Bulk approval executed', { route: ROUTE, adminId, action, affectedCount, approvalId: id });
        return success({ decision: 'approved', id, affectedCount });
    } catch (e) {
        log.error('Approved bulk action execution failed', { route: ROUTE, error: e, approvalId: id });
        return error('Action execution failed after approval', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: ROUTE });
export const POST = withErrorHandling(POSTHandler, { route: ROUTE });
