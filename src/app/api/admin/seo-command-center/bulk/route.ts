import { NextRequest } from 'next/server';
import { revalidateTag, revalidatePath } from 'next/cache';
import { sql } from 'drizzle-orm';

import { requireSuperAdminOnly } from '@/app/api/_lib/adminAuth';
import { db, success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { PAGE_SEO_CACHE_TAG } from '@/lib/pageSeoOverrides.server';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-command-center/bulk';

type BulkAction =
    | 'find_replace_titles'
    | 'find_replace_descriptions'
    | 'set_noindex_draft_pages'
    | 'clear_all_overrides'
    | 'revalidate_seo_caches';

interface FindReplacePayload {
    action: 'find_replace_titles' | 'find_replace_descriptions';
    entity: 'procedures' | 'staff';
    find: string;
    replace: string;
    dryRun?: boolean;
}

interface SetNoindexPayload {
    action: 'set_noindex_draft_pages';
    dryRun?: boolean;
}

interface ClearAllOverridesPayload {
    action: 'clear_all_overrides';
    confirm: true;
}

interface RevalidatePayload {
    action: 'revalidate_seo_caches';
}

type BulkPayload = FindReplacePayload | SetNoindexPayload | ClearAllOverridesPayload | RevalidatePayload;

function invalidateAll() {
    revalidateTag(PAGE_SEO_CACHE_TAG, { expire: 0 });
    revalidateTag('global-seo-config', { expire: 0 });
    revalidateTag('robots-txt', { expire: 0 });
    revalidateTag('sitemap-config', { expire: 0 });
    try {
        revalidatePath('/', 'layout');
    } catch {
        /* noop */
    }
}

async function POSTHandler(request: NextRequest) {
    const auth = await requireSuperAdminOnly(request);
    if (!auth.allowed) return auth.response;

    let body: BulkPayload | null = null;
    try {
        body = (await request.json()) as BulkPayload;
    } catch {
        return error('Invalid JSON body', 400);
    }

    if (!body || typeof body !== 'object' || !('action' in body)) {
        return error('Missing `action` field', 400);
    }

    try {
        switch (body.action) {
            case 'find_replace_titles':
            case 'find_replace_descriptions': {
                if (typeof body.find !== 'string' || typeof body.replace !== 'string') {
                    return error('`find` and `replace` must be strings', 400);
                }
                if (body.find.length === 0) {
                    return error('`find` must not be empty', 400);
                }
                const allowedEntities = ['procedures', 'staff'] as const;
                if (!allowedEntities.includes(body.entity)) {
                    return error(`entity must be one of ${allowedEntities.join(', ')}`, 400);
                }
                const column = body.action === 'find_replace_titles' ? 'seo_title' : 'seo_description';

                // Preview count
                const countResult = await db.execute<{ count: string }>(
                    sql.raw(
                        `SELECT COUNT(*)::text AS count FROM ${body.entity} WHERE ${column} LIKE '%${body.find.replace(/[%_']/g, '\\$&')}%'`
                    )
                );
                const affectedCount = Number(
                    (countResult as unknown as { rows?: { count: string }[] }).rows?.[0]?.count ?? 0
                );

                if (body.dryRun) {
                    return success({ action: body.action, affectedCount, dryRun: true });
                }

                await db.execute(
                    sql.raw(
                        `UPDATE ${body.entity} SET ${column} = REPLACE(${column}, '${body.find.replace(/'/g, "''")}', '${body.replace.replace(/'/g, "''")}') WHERE ${column} LIKE '%${body.find.replace(/[%_']/g, '\\$&')}%'`
                    )
                );

                invalidateAll();
                log.info('Bulk find/replace applied', {
                    route: ROUTE,
                    adminId: auth.user.id,
                    entity: body.entity,
                    column,
                    affectedCount,
                });
                return success({ action: body.action, affectedCount, dryRun: false });
            }

            case 'set_noindex_draft_pages': {
                const countResult = await db.execute<{ count: string }>(
                    sql.raw(
                        `SELECT COUNT(*)::text AS count FROM patient_content WHERE is_published = 0`
                    )
                );
                const affectedCount = Number(
                    (countResult as unknown as { rows?: { count: string }[] }).rows?.[0]?.count ?? 0
                );

                if (body.dryRun) {
                    return success({ action: body.action, affectedCount, dryRun: true });
                }

                await db.execute(
                    sql.raw(
                        `UPDATE patient_content SET seo_metadata = jsonb_set(COALESCE(seo_metadata, '{}'::json)::jsonb, '{robots}', '"noindex, nofollow"'::jsonb, true) WHERE is_published = 0`
                    )
                );
                invalidateAll();
                log.info('Bulk noindex-drafts applied', {
                    route: ROUTE,
                    adminId: auth.user.id,
                    affectedCount,
                });
                return success({ action: body.action, affectedCount, dryRun: false });
            }

            case 'clear_all_overrides': {
                if (body.confirm !== true) {
                    return error('confirm must be true to clear all page overrides', 400);
                }
                const result = await db.execute<{ count: string }>(
                    sql.raw(
                        `WITH deleted AS (DELETE FROM page_seo_overrides RETURNING id) SELECT COUNT(*)::text AS count FROM deleted`
                    )
                );
                const affectedCount = Number(
                    (result as unknown as { rows?: { count: string }[] }).rows?.[0]?.count ?? 0
                );
                invalidateAll();
                log.warn('All page SEO overrides cleared via bulk action', {
                    route: ROUTE,
                    adminId: auth.user.id,
                    affectedCount,
                });
                return success({ action: body.action, affectedCount });
            }

            case 'revalidate_seo_caches': {
                invalidateAll();
                log.info('SEO caches manually revalidated', {
                    route: ROUTE,
                    adminId: auth.user.id,
                });
                return success({ action: body.action, ok: true });
            }

            default:
                return error(`Unknown action: ${(body as { action: string }).action}`, 400);
        }
    } catch (e) {
        log.error('Bulk SEO action failed', { route: ROUTE, error: e });
        return error('Bulk SEO action failed', 500);
    }
}

export const POST = withErrorHandling(POSTHandler, { route: ROUTE });
