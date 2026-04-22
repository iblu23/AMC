import { NextRequest } from 'next/server';
import { sql } from 'drizzle-orm';

import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { db, success, error } from '@/db/drizzle';
import { suggestInternalLinks } from '@/lib/contentSeoAi.server';
import { log } from '@/lib/logger';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-command-center/link-suggestions';

interface RequestPayload {
    entityType: 'procedure' | 'news';
    entityId: number;
    locale?: string;
}

async function buildPageIndex(): Promise<{ path: string; label: string; keywords: string }[]> {
    const index: { path: string; label: string; keywords: string }[] = [];

    try {
        const procRows = await db.execute<{ slug: string; name: string; seo_data: string | null }>(
            sql.raw('SELECT slug, name, seo_data FROM procedures WHERE is_active = 1 LIMIT 60')
        );
        const procs = ((procRows as unknown as { rows?: { slug: string; name: string; seo_data: string | null }[] }).rows ?? (procRows as unknown as { slug: string; name: string; seo_data: string | null }[]));
        for (const p of procs) {
            let kws = '';
            if (p.seo_data) {
                try {
                    const d = JSON.parse(p.seo_data) as Record<string, unknown>;
                    const k = d.keywords ?? d.focus_keywords ?? d.focusKeywords ?? '';
                    kws = Array.isArray(k) ? k.join(', ') : String(k);
                } catch { /* ignore */ }
            }
            index.push({ path: `/zabiegi/${p.slug}`, label: p.name, keywords: kws });
        }
    } catch { /* ignore */ }

    try {
        const overrideRows = await db.execute<{ page_key: string; locale: string; focus_keywords: string | null }>(
            sql.raw('SELECT page_key, locale, focus_keywords FROM page_seo_overrides WHERE focus_keywords IS NOT NULL AND focus_keywords <> \'\'')
        );
        const overrides = ((overrideRows as unknown as { rows?: { page_key: string; locale: string; focus_keywords: string | null }[] }).rows ?? (overrideRows as unknown as { page_key: string; locale: string; focus_keywords: string | null }[]));
        for (const o of overrides) {
            index.push({
                path: `/${o.page_key}`,
                label: `${o.page_key} (${o.locale})`,
                keywords: o.focus_keywords ?? '',
            });
        }
    } catch { /* ignore */ }

    return index;
}

async function POSTHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    let body: unknown;
    try { body = await request.json(); } catch { return error('Invalid JSON body', 400); }

    const payload = body as Partial<RequestPayload>;
    if (!payload.entityType || !payload.entityId) {
        return error('entityType and entityId are required', 400);
    }

    let contentText = '';
    try {
        if (payload.entityType === 'procedure') {
            const rows = await db.execute<{ description: string | null }>(
                sql.raw(`SELECT description FROM procedures WHERE id = ${Number(payload.entityId)} LIMIT 1`)
            );
            const data = ((rows as unknown as { rows?: { description: string | null }[] }).rows ?? (rows as unknown as { description: string | null }[]));
            contentText = data[0]?.description ?? '';
        } else {
            const rows = await db.execute<{ content: string | null }>(
                sql.raw(`SELECT content FROM news WHERE id = ${Number(payload.entityId)} LIMIT 1`)
            );
            const data = ((rows as unknown as { rows?: { content: string | null }[] }).rows ?? (rows as unknown as { content: string | null }[]));
            contentText = data[0]?.content ?? '';
        }
    } catch (e) {
        log.warn('link-suggestions: failed to fetch entity content', { error: e });
    }

    if (!contentText) {
        return error('No content found for this entity', 404);
    }

    try {
        const pageIndex = await buildPageIndex();
        const result = await suggestInternalLinks(contentText, pageIndex);
        return success({ ...result, fetchedAt: new Date().toISOString() });
    } catch (e) {
        log.error('Link suggestions AI failed', { route: ROUTE, error: e });
        return error('AI suggestion failed — check GEMINI_API_KEY or HF_TOKEN', 502);
    }
}

export const POST = withErrorHandling(POSTHandler, { route: ROUTE });
