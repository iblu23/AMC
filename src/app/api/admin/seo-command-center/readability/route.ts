import { NextRequest } from 'next/server';
import { sql } from 'drizzle-orm';

import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { db, success } from '@/db/drizzle';
import { scoreReadabilityPl } from '@/lib/readabilityPl';
import { log } from '@/lib/logger';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-command-center/readability';

export interface ReadabilityRow {
    entityType: 'procedure' | 'news';
    entityId: number;
    label: string;
    path: string;
    score: number;
    grade: string;
    wordCount: number;
    sentenceCount: number;
    avgWordsPerSentence: number;
}

async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    const rows: ReadabilityRow[] = [];

    try {
        const procRows = await db.execute<{
            id: number;
            slug: string;
            name: string;
            description: string | null;
        }>(sql.raw('SELECT id, slug, name, description FROM procedures WHERE description IS NOT NULL AND description <> \'\' LIMIT 100'));
        const procData = ((procRows as unknown as { rows?: { id: number; slug: string; name: string; description: string | null }[] }).rows ?? (procRows as unknown as { id: number; slug: string; name: string; description: string | null }[]));
        for (const r of procData) {
            if (!r.description) continue;
            const result = scoreReadabilityPl(r.description);
            rows.push({
                entityType: 'procedure',
                entityId: r.id,
                label: r.name,
                path: `/zabiegi/${r.slug}`,
                score: result.score,
                grade: result.grade,
                wordCount: result.wordCount,
                sentenceCount: result.sentenceCount,
                avgWordsPerSentence: result.avgWordsPerSentence,
            });
        }
    } catch (e) {
        log.warn('readability: failed to query procedures', { error: e });
    }

    try {
        const newsRows = await db.execute<{
            id: number;
            slug: string;
            title: string;
            content: string | null;
        }>(sql.raw('SELECT id, slug, title, content FROM news WHERE content IS NOT NULL AND content <> \'\' AND is_published = 1 LIMIT 100'));
        const newsData = ((newsRows as unknown as { rows?: { id: number; slug: string; title: string; content: string | null }[] }).rows ?? (newsRows as unknown as { id: number; slug: string; title: string; content: string | null }[]));
        for (const r of newsData) {
            if (!r.content) continue;
            const result = scoreReadabilityPl(r.content);
            rows.push({
                entityType: 'news',
                entityId: r.id,
                label: r.title,
                path: `/aktualnosci/${r.slug}`,
                score: result.score,
                grade: result.grade,
                wordCount: result.wordCount,
                sentenceCount: result.sentenceCount,
                avgWordsPerSentence: result.avgWordsPerSentence,
            });
        }
    } catch (e) {
        log.warn('readability: failed to query news', { error: e });
    }

    rows.sort((a, b) => a.score - b.score);

    return success({ rows, fetchedAt: new Date().toISOString() });
}

export const GET = withErrorHandling(GETHandler, { route: ROUTE });
