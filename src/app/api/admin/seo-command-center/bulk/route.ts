import { NextRequest } from 'next/server';
import { revalidateTag, revalidatePath } from 'next/cache';
import { sql } from 'drizzle-orm';

import { requireSuperAdminOnly } from '@/app/api/_lib/adminAuth';
import { db, success, error } from '@/db/drizzle';
import { bulkActionLog, bulkPendingApprovals } from '@/db/schema';
import { log } from '@/lib/logger';
import { PAGE_SEO_CACHE_TAG } from '@/lib/pageSeoOverrides.server';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-command-center/bulk';
const APPROVAL_THRESHOLD = 50;

// ─── Types ───────────────────────────────────────────────────────────────────

interface FindReplacePayload {
    action: 'find_replace_titles' | 'find_replace_descriptions';
    entity: 'procedures' | 'staff' | 'news' | 'patient_content';
    find: string;
    replace: string;
    useRegex?: boolean;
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
    tags?: string[];
    paths?: string[];
    template?: 'procedures' | 'staff' | 'news' | 'patients' | 'all';
}

interface HreflangResyncPayload {
    action: 'hreflang_resync';
    entity: 'procedures' | 'staff' | 'news';
    dryRun?: boolean;
}

type BulkPayload =
    | FindReplacePayload
    | SetNoindexPayload
    | ClearAllOverridesPayload
    | RevalidatePayload
    | HreflangResyncPayload;

// ─── Helpers ─────────────────────────────────────────────────────────────────

function invalidateAll() {
    revalidateTag(PAGE_SEO_CACHE_TAG, { expire: 0 });
    revalidateTag('global-seo-config', { expire: 0 });
    revalidateTag('robots-txt', { expire: 0 });
    revalidateTag('sitemap-config', { expire: 0 });
    try { revalidatePath('/', 'layout'); } catch { /* noop */ }
}

function escapeSqlLike(s: string): string {
    return s.replace(/[%_']/g, '\\$&');
}
function escapeSqlStr(s: string): string {
    return s.replace(/'/g, "''");
}

async function logAction(
    adminId: number,
    action: string,
    entity: string | null,
    params: unknown,
    affectedCount: number,
    dryRun: boolean,
    changeset: unknown = null
) {
    try {
        await db.insert(bulkActionLog).values({
            action,
            entity,
            params: params as Record<string, unknown>,
            affectedCount,
            dryRun: dryRun ? 1 : 0,
            changeset: changeset as Record<string, unknown>,
            triggeredBy: adminId,
        });
    } catch (e) {
        log.error('Failed to write bulk_action_log', { error: e });
    }
}

async function createPendingApproval(
    adminId: number,
    action: string,
    entity: string | null,
    params: unknown,
    affectedCount: number,
    preview: unknown
): Promise<number> {
    const expires = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const rows = await db.insert(bulkPendingApprovals).values({
        action,
        entity,
        params: params as Record<string, unknown>,
        affectedCount,
        preview: preview as Record<string, unknown>,
        status: 'pending',
        requestedBy: adminId,
        expiresAt: expires,
    }).returning({ id: bulkPendingApprovals.id });
    return rows[0]?.id ?? 0;
}

// ─── Handler ─────────────────────────────────────────────────────────────────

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

    const adminId = auth.user.id as number;

    try {
        switch (body.action) {
            // ─── Find & Replace (plain + regex) ──────────────────────────────
            case 'find_replace_titles':
            case 'find_replace_descriptions': {
                const { find, replace, useRegex, dryRun, entity } = body;
                if (typeof find !== 'string' || typeof replace !== 'string') {
                    return error('`find` and `replace` must be strings', 400);
                }
                if (!find) return error('`find` must not be empty', 400);

                const allowedEntities = ['procedures', 'staff', 'news', 'patient_content'] as const;
                if (!allowedEntities.includes(entity)) {
                    return error(`entity must be one of: ${allowedEntities.join(', ')}`, 400);
                }

                if (useRegex) {
                    try { new RegExp(find); } catch {
                        return error('Invalid regex pattern in `find`', 400);
                    }
                }

                const column = body.action === 'find_replace_titles' ? 'seo_title' : 'seo_description';
                const table = entity;

                // Build preview of affected rows
                let previewRows: { id: number; slug: string; current_val: string }[] = [];
                let affectedCount = 0;

                if (useRegex) {
                    const escapedRegex = escapeSqlStr(find);
                    const previewResult = await db.execute<{ id: number; slug: string; current_val: string }>(
                        sql.raw(
                            `SELECT id, slug, ${column} AS current_val FROM ${table}
                             WHERE ${column} IS NOT NULL AND ${column} ~ '${escapedRegex}'
                             LIMIT 200`
                        )
                    );
                    previewRows = (previewResult as unknown as { rows: typeof previewRows }).rows ?? [];
                    affectedCount = previewRows.length;
                } else {
                    const escapedFind = escapeSqlLike(find);
                    const countResult = await db.execute<{ count: string }>(
                        sql.raw(`SELECT COUNT(*)::text AS count FROM ${table} WHERE ${column} LIKE '%${escapedFind}%'`)
                    );
                    affectedCount = Number((countResult as unknown as { rows: {count:string}[] }).rows?.[0]?.count ?? 0);

                    if (!dryRun || affectedCount <= 200) {
                        const pvResult = await db.execute<{ id: number; slug: string; current_val: string }>(
                            sql.raw(`SELECT id, slug, ${column} AS current_val FROM ${table} WHERE ${column} LIKE '%${escapedFind}%' LIMIT 200`)
                        );
                        previewRows = (pvResult as unknown as { rows: typeof previewRows }).rows ?? [];
                    }
                }

                if (dryRun) {
                    await logAction(adminId, body.action, entity, { find, replace, useRegex }, affectedCount, true, previewRows);
                    return success({ action: body.action, affectedCount, dryRun: true, previewRows });
                }

                // Permission gate: require approval for large ops
                if (affectedCount > APPROVAL_THRESHOLD) {
                    const approvalId = await createPendingApproval(
                        adminId, body.action, entity,
                        { find, replace, useRegex, column },
                        affectedCount, previewRows.slice(0, 50)
                    );
                    log.warn('Bulk op staged for approval', { route: ROUTE, adminId, action: body.action, affectedCount, approvalId });
                    return success({ action: body.action, requiresApproval: true, affectedCount, approvalId });
                }

                if (useRegex) {
                    const escapedRegex = escapeSqlStr(find);
                    const escapedReplace = escapeSqlStr(replace);
                    await db.execute(sql.raw(
                        `UPDATE ${table} SET ${column} = REGEXP_REPLACE(${column}, '${escapedRegex}', '${escapedReplace}', 'g')
                         WHERE ${column} IS NOT NULL AND ${column} ~ '${escapedRegex}'`
                    ));
                } else {
                    await db.execute(sql.raw(
                        `UPDATE ${table} SET ${column} = REPLACE(${column}, '${escapeSqlStr(find)}', '${escapeSqlStr(replace)}')
                         WHERE ${column} LIKE '%${escapeSqlLike(find)}%'`
                    ));
                }

                invalidateAll();
                await logAction(adminId, body.action, entity, { find, replace, useRegex }, affectedCount, false, previewRows);
                log.info('Bulk find/replace committed', { route: ROUTE, adminId, entity, column, affectedCount, useRegex });
                return success({ action: body.action, affectedCount, dryRun: false });
            }

            // ─── Noindex drafts ───────────────────────────────────────────────
            case 'set_noindex_draft_pages': {
                const countResult = await db.execute<{ count: string }>(
                    sql.raw('SELECT COUNT(*)::text AS count FROM patient_content WHERE is_published = 0')
                );
                const affectedCount = Number((countResult as unknown as { rows: {count:string}[] }).rows?.[0]?.count ?? 0);

                if (body.dryRun) {
                    await logAction(adminId, body.action, 'patient_content', {}, affectedCount, true);
                    return success({ action: body.action, affectedCount, dryRun: true });
                }

                await db.execute(sql.raw(
                    `UPDATE patient_content
                     SET seo_metadata = jsonb_set(COALESCE(seo_metadata, '{}'::json)::jsonb, '{robots}', '"noindex, nofollow"'::jsonb, true)
                     WHERE is_published = 0`
                ));
                invalidateAll();
                await logAction(adminId, body.action, 'patient_content', {}, affectedCount, false);
                log.info('Bulk noindex-drafts applied', { route: ROUTE, adminId, affectedCount });
                return success({ action: body.action, affectedCount, dryRun: false });
            }

            // ─── Clear all SEO overrides ──────────────────────────────────────
            case 'clear_all_overrides': {
                if (body.confirm !== true) return error('confirm must be true', 400);
                const result = await db.execute<{ count: string }>(
                    sql.raw('WITH deleted AS (DELETE FROM page_seo_overrides RETURNING id) SELECT COUNT(*)::text AS count FROM deleted')
                );
                const affectedCount = Number((result as unknown as { rows: {count:string}[] }).rows?.[0]?.count ?? 0);
                invalidateAll();
                await logAction(adminId, body.action, 'page_seo_overrides', {}, affectedCount, false);
                log.warn('All page SEO overrides cleared', { route: ROUTE, adminId, affectedCount });
                return success({ action: body.action, affectedCount });
            }

            // ─── Cache revalidation by tag / path / template ─────────────────
            case 'revalidate_seo_caches': {
                const { tags, paths, template } = body;

                if (template) {
                    const templateTags: Record<string, string[]> = {
                        procedures: ['procedures', PAGE_SEO_CACHE_TAG],
                        staff: ['staff', PAGE_SEO_CACHE_TAG],
                        news: ['news', PAGE_SEO_CACHE_TAG],
                        patients: ['patient_content', PAGE_SEO_CACHE_TAG],
                        all: [PAGE_SEO_CACHE_TAG, 'global-seo-config', 'robots-txt', 'sitemap-config'],
                    };
                    for (const tag of templateTags[template] ?? []) {
                        revalidateTag(tag, { expire: 0 });
                    }
                } else if (tags?.length || paths?.length) {
                    for (const tag of tags ?? []) {
                        if (typeof tag === 'string' && tag.length < 200) {
                            revalidateTag(tag, { expire: 0 });
                        }
                    }
                    for (const p of paths ?? []) {
                        if (typeof p === 'string' && p.startsWith('/')) {
                            try { revalidatePath(p); } catch { /* noop */ }
                        }
                    }
                } else {
                    invalidateAll();
                }

                await logAction(adminId, body.action, null, { tags, paths, template }, 0, false);
                log.info('SEO caches revalidated', { route: ROUTE, adminId, tags, paths, template });
                return success({ action: body.action, ok: true });
            }

            // ─── Hreflang re-sync ─────────────────────────────────────────────
            case 'hreflang_resync': {
                const { entity, dryRun } = body;
                const allowedEntities = ['procedures', 'staff', 'news'] as const;
                if (!allowedEntities.includes(entity)) {
                    return error(`entity must be one of: ${allowedEntities.join(', ')}`, 400);
                }

                // Count rows with non-null slug and is_active/is_published
                const statusCol = entity === 'news' ? 'is_published' : 'is_active';
                const countResult = await db.execute<{ count: string }>(
                    sql.raw(`SELECT COUNT(*)::text AS count FROM ${entity} WHERE slug IS NOT NULL AND TRIM(slug) <> '' AND ${statusCol} = 1`)
                );
                const affectedCount = Number((countResult as unknown as { rows: {count:string}[] }).rows?.[0]?.count ?? 0);

                if (dryRun) {
                    await logAction(adminId, body.action, entity, {}, affectedCount, true);
                    return success({ action: body.action, entity, affectedCount, dryRun: true,
                        message: 'Hreflang re-sync would regenerate content_translations entries to ensure locale consistency.' });
                }

                // Re-sync: ensure content_translations has entries for all 3 locales
                const locales = ['en', 'de'];
                const sourceCol = entity === 'news' ? 'title' : 'name';

                await db.execute(sql.raw(
                    `INSERT INTO content_translations (entity_type, entity_id, language, field_name, translated_content)
                     SELECT '${entity}', e.id, l.lang, '${sourceCol}', e.${sourceCol}
                     FROM ${entity} e
                     CROSS JOIN (VALUES ${locales.map(l => `('${l}')`).join(',')}) AS l(lang)
                     WHERE e.slug IS NOT NULL AND TRIM(e.slug) <> '' AND e.${statusCol} = 1
                     ON CONFLICT (entity_type, entity_id, language, field_name) DO NOTHING`
                ));

                invalidateAll();
                await logAction(adminId, body.action, entity, { locales }, affectedCount, false);
                log.info('Hreflang resync committed', { route: ROUTE, adminId, entity, affectedCount });
                return success({ action: body.action, entity, affectedCount, dryRun: false });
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
