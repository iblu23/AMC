import { NextRequest } from 'next/server';
import { sql } from 'drizzle-orm';

import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { db, success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-command-center/image-alts';

export interface ImageAltRow {
    table: 'images' | 'news' | 'procedures' | 'gallery_section_photos';
    id: number;
    imageUrl: string;
    altText: string | null;
    label: string;
    missingAlt: boolean;
}

type RawRow = { id: number; image_url: string | null; alt_text: string | null; label: string };

async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    const url = new URL(request.url);
    const missingOnly = url.searchParams.get('missing') === '1';

    const rows: ImageAltRow[] = [];

    const queries: { table: ImageAltRow['table']; sql: string }[] = [
        {
            table: 'images',
            sql: 'SELECT id, COALESCE(url, webp_url, avif_url) AS image_url, alt_text, COALESCE(filename, \'\') AS label FROM images ORDER BY created_at DESC LIMIT 200',
        },
        {
            table: 'news',
            sql: 'SELECT id, image_url, image_alt AS alt_text, title AS label FROM news ORDER BY created_at DESC LIMIT 100',
        },
        {
            table: 'procedures',
            sql: 'SELECT id, image_url, image_alt AS alt_text, name AS label FROM procedures ORDER BY created_at DESC LIMIT 100',
        },
        {
            table: 'gallery_section_photos',
            sql: 'SELECT id, url AS image_url, alt_text, COALESCE(caption, url) AS label FROM gallery_section_photos ORDER BY created_at DESC LIMIT 200',
        },
    ];

    for (const q of queries) {
        try {
            const result = await db.execute<RawRow>(sql.raw(q.sql));
            const data = (result as unknown as { rows: RawRow[] }).rows ?? (result as unknown as RawRow[]);
            for (const row of data) {
                if (!row.image_url) continue;
                const missing = !row.alt_text || row.alt_text.trim() === '';
                if (missingOnly && !missing) continue;
                rows.push({
                    table: q.table,
                    id: row.id,
                    imageUrl: row.image_url,
                    altText: row.alt_text ?? null,
                    label: row.label ?? '',
                    missingAlt: missing,
                });
            }
        } catch (e) {
            log.warn(`image-alts: failed to query ${q.table}`, { error: e });
        }
    }

    const missingCount = rows.filter((r) => r.missingAlt).length;

    return success({ rows, missingCount, fetchedAt: new Date().toISOString() });
}

interface SavePayload {
    table: ImageAltRow['table'];
    id: number;
    altText: string;
}

const TABLE_COLUMN_MAP: Record<ImageAltRow['table'], string> = {
    images: 'alt_text',
    news: 'image_alt',
    procedures: 'image_alt',
    gallery_section_photos: 'alt_text',
};

async function POSTHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    let body: unknown;
    try { body = await request.json(); } catch { return error('Invalid JSON body', 400); }

    const payload = body as Partial<SavePayload>;
    if (!payload.table || !payload.id || typeof payload.altText !== 'string') {
        return error('Missing required fields: table, id, altText', 400);
    }

    const allowedTables = Object.keys(TABLE_COLUMN_MAP);
    if (!allowedTables.includes(payload.table)) {
        return error('Invalid table', 400);
    }

    const column = TABLE_COLUMN_MAP[payload.table];
    const safeAlt = payload.altText.replace(/'/g, "''").slice(0, 300);

    try {
        await db.execute(
            sql.raw(`UPDATE ${payload.table} SET ${column} = '${safeAlt}' WHERE id = ${Number(payload.id)}`)
        );
        log.info('Image alt saved', {
            route: ROUTE,
            table: payload.table,
            id: payload.id,
            adminId: auth.user.id,
        });
        return success({ saved: true });
    } catch (e) {
        log.error('Failed to save image alt', { route: ROUTE, error: e });
        return error('Failed to save image alt', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: ROUTE });
export const POST = withErrorHandling(POSTHandler, { route: ROUTE });
