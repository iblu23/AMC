import { NextRequest } from 'next/server';
import { sql } from 'drizzle-orm';

import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { db, success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-command-center/keyword-cannibalization';

interface KeywordSource {
    keyword: string;
    source: string;
    entityType: string;
    entityId: number | string;
    pageLabel: string;
    path: string;
}

interface CannibalizationGroup {
    keyword: string;
    pages: { entityType: string; entityId: number | string; label: string; path: string }[];
}

function normalizeKeyword(kw: string): string {
    return kw.toLowerCase().trim().replace(/[^a-z0-9ąćęłńóśźżA-Z0-9ĄĆĘŁŃÓŚŹŻ\s-]/g, '');
}

async function collectKeywordSources(): Promise<KeywordSource[]> {
    const sources: KeywordSource[] = [];

    try {
        const pageRows = await db.execute<{
            page_key: string;
            locale: string;
            focus_keywords: string | null;
        }>(
            sql.raw(
                'SELECT page_key, locale, focus_keywords FROM page_seo_overrides WHERE focus_keywords IS NOT NULL AND focus_keywords <> \'\''
            )
        );
        type PageRow = { page_key: string; locale: string; focus_keywords: string | null };
        const pageData = ((pageRows as unknown as { rows?: PageRow[] }).rows ?? (pageRows as unknown as PageRow[]));
        for (const row of pageData) {
            if (!row.focus_keywords) continue;
            const kws = row.focus_keywords.split(',').map((k: string) => k.trim()).filter(Boolean);
            for (const kw of kws) {
                sources.push({
                    keyword: normalizeKeyword(kw),
                    source: 'page_seo_overrides',
                    entityType: 'page',
                    entityId: `${row.page_key}:${row.locale}`,
                    pageLabel: `${row.page_key} (${row.locale})`,
                    path: `/${row.page_key}`,
                });
            }
        }
    } catch (e) {
        log.warn('Cannibalization: failed to query page_seo_overrides', { error: e });
    }

    try {
        const procRows = await db.execute<{
            id: number;
            slug: string;
            name: string;
            seo_data: string | null;
        }>(sql.raw('SELECT id, slug, name, seo_data FROM procedures WHERE seo_data IS NOT NULL'));
        type ProcRow = { id: number; slug: string; name: string; seo_data: string | null };
        const procData = ((procRows as unknown as { rows?: ProcRow[] }).rows ?? (procRows as unknown as ProcRow[]));
        for (const row of procData) {
            if (!row.seo_data) continue;
            let parsed: Record<string, unknown>;
            try { parsed = JSON.parse(row.seo_data); } catch { continue; }
            const kwField = parsed.keywords ?? parsed.focus_keywords ?? parsed.focusKeywords;
            const kws = Array.isArray(kwField)
                ? kwField.map(String)
                : typeof kwField === 'string'
                  ? kwField.split(',')
                  : [];
            for (const kw of kws.map((k: string) => k.trim()).filter(Boolean)) {
                sources.push({
                    keyword: normalizeKeyword(kw),
                    source: 'procedures',
                    entityType: 'procedure',
                    entityId: row.id,
                    pageLabel: row.name,
                    path: `/zabiegi/${row.slug}`,
                });
            }
        }
    } catch (e) {
        log.warn('Cannibalization: failed to query procedures', { error: e });
    }

    try {
        const newsRows = await db.execute<{
            id: number;
            slug: string;
            title: string;
            seo_metadata: string | null;
        }>(sql.raw('SELECT id, slug, title, seo_metadata FROM news WHERE seo_metadata IS NOT NULL'));
        type NewsRow = { id: number; slug: string; title: string; seo_metadata: string | null };
        const newsData = ((newsRows as unknown as { rows?: NewsRow[] }).rows ?? (newsRows as unknown as NewsRow[]));
        for (const row of newsData) {
            if (!row.seo_metadata) continue;
            let parsed: Record<string, unknown>;
            try { parsed = JSON.parse(row.seo_metadata); } catch { continue; }
            const kwField = parsed.keywords ?? parsed.focus_keywords ?? parsed.focusKeywords;
            const kws = Array.isArray(kwField)
                ? kwField.map(String)
                : typeof kwField === 'string'
                  ? kwField.split(',')
                  : [];
            for (const kw of kws.map((k: string) => k.trim()).filter(Boolean)) {
                sources.push({
                    keyword: normalizeKeyword(kw),
                    source: 'news',
                    entityType: 'news',
                    entityId: row.id,
                    pageLabel: row.title,
                    path: `/aktualnosci/${row.slug}`,
                });
            }
        }
    } catch (e) {
        log.warn('Cannibalization: failed to query news', { error: e });
    }

    return sources;
}

async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    try {
        const allSources = await collectKeywordSources();

        const map = new Map<string, KeywordSource[]>();
        for (const src of allSources) {
            if (!src.keyword) continue;
            const existing = map.get(src.keyword) ?? [];
            existing.push(src);
            map.set(src.keyword, existing);
        }

        const groups: CannibalizationGroup[] = [];
        for (const [keyword, pages] of map.entries()) {
            if (pages.length < 2) continue;
            groups.push({
                keyword,
                pages: pages.map((p) => ({
                    entityType: p.entityType,
                    entityId: p.entityId,
                    label: p.pageLabel,
                    path: p.path,
                })),
            });
        }

        groups.sort((a, b) => b.pages.length - a.pages.length);

        return success({ groups, totalKeywords: map.size, fetchedAt: new Date().toISOString() });
    } catch (e) {
        log.error('Keyword cannibalization query failed', { route: ROUTE, error: e });
        return error('Failed to compute keyword cannibalization', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: ROUTE });
