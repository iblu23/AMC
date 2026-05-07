import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/db/drizzle';
import { requireAdminRole } from '../_lib/adminAuth';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { log } from '@/lib/logger';
import { upsertContentTranslation } from '../translations/_lib/upsertContentTranslation';
import { generateLocalizedSlug } from '@/server/services/translationIntegrityService';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const SLUG_ENTITY_TYPES = [
    'procedures',
    'news',
    'staff',
    'services',
    'procedure_categories',
] as const;
type SlugEntityType = (typeof SLUG_ENTITY_TYPES)[number];

const ENTITY_TABLE_MAP: Record<SlugEntityType, { table: string; nameCol: string }> = {
    procedures: { table: 'procedures', nameCol: 'name' },
    news: { table: 'news', nameCol: 'title' },
    staff: { table: 'staff', nameCol: 'name' },
    services: { table: 'services', nameCol: 'name' },
    procedure_categories: { table: 'procedure_categories', nameCol: 'name' },
};

function normalizeSlug(raw: string): string {
    return raw
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .substring(0, 100);
}

async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    const results: Record<
        string,
        Array<{
            id: number;
            name: string;
            slug: string | null;
            translations: Record<string, string>;
        }>
    > = {};

    for (const entityType of SLUG_ENTITY_TYPES) {
        const { table, nameCol } = ENTITY_TABLE_MAP[entityType];

        const { rows } = await query<{ id: number; name: string; slug: string | null }>(
            `SELECT id, ${nameCol} AS name, slug FROM ${table}
             WHERE slug IS NOT NULL AND slug != ''
             ORDER BY ${nameCol}`,
            []
        );

        if (rows.length === 0) {
            results[entityType] = [];
            continue;
        }

        const ids = rows.map((r) => r.id);
        const { rows: translationRows } = await query<{
            entity_id: number;
            lang: string;
            value: string;
        }>(
            `SELECT entity_id, lang, value
             FROM content_translations
             WHERE entity_type = $1 AND field_name = 'slug'
               AND lang IN ('en', 'de')
               AND entity_id = ANY($2::int[])`,
            [entityType, ids]
        );

        const translationMap = new Map<number, Record<string, string>>();
        for (const t of translationRows) {
            if (!translationMap.has(t.entity_id)) translationMap.set(t.entity_id, {});
            // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
            translationMap.get(t.entity_id)![t.lang] = t.value;
        }

        results[entityType] = rows.map((r) => ({
            id: r.id,
            name: r.name,
            slug: r.slug,
            translations: translationMap.get(r.id) ?? {},
        }));
    }

    return NextResponse.json({ success: true, data: results });
}

export const GET = withErrorHandling(GETHandler, { route: '/api/url-translations' });

async function PUTHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    const body = (await request.json()) as {
        entityType?: string;
        entityId?: unknown;
        translations?: Record<string, string>;
    };

    if (!body.entityType || !SLUG_ENTITY_TYPES.includes(body.entityType as SlugEntityType)) {
        return NextResponse.json({ success: false, error: 'Invalid entityType' }, { status: 400 });
    }

    const entityId = Number(body.entityId);
    if (!Number.isInteger(entityId) || entityId <= 0) {
        return NextResponse.json({ success: false, error: 'Invalid entityId' }, { status: 400 });
    }

    if (!body.translations || typeof body.translations !== 'object') {
        return NextResponse.json(
            { success: false, error: 'translations object is required' },
            { status: 400 }
        );
    }

    const saved: string[] = [];
    const deleted: string[] = [];

    for (const [lang, rawValue] of Object.entries(body.translations)) {
        if (lang !== 'en' && lang !== 'de') continue;

        if (!rawValue || typeof rawValue !== 'string' || !rawValue.trim()) {
            await query(
                `DELETE FROM content_translations
                 WHERE entity_type = $1 AND entity_id = $2 AND field_name = 'slug' AND lang = $3`,
                [body.entityType, entityId, lang]
            );
            deleted.push(lang);
            continue;
        }

        const normalized = normalizeSlug(rawValue.trim());
        if (!normalized) continue;

        const locale = lang === 'en' ? 'en-GB' : 'de-DE';
        const slugData = generateLocalizedSlug(normalized, locale);

        await upsertContentTranslation({
            entity_type: body.entityType,
            entity_id: entityId,
            field_name: 'slug',
            lang,
            locale,
            value: normalized,
            auto_translated: 0,
            human_verified: 1,
            source_lang: 'pl',
            source_locale: 'pl-PL',
            source_value: null,
            translation_provider: 'manual',
            translation_engine: null,
            translation_confidence: 100,
            linguistic_score: null,
            cultural_score: null,
            validation_status: 'passed',
            validation_issues: '[]',
            slug: slugData.slug,
            slug_encoded: slugData.encodedSlug,
            is_rtl: 0,
            verification_notes: null,
            verified_at: new Date(),
            verified_by: auth.user.id,
        });

        saved.push(lang);
    }

    log.info('url_slug_translations_saved', {
        route: '/api/url-translations',
        entityType: body.entityType,
        entityId,
        saved,
        deleted,
        actorId: auth.user.id,
    });

    return NextResponse.json({ success: true, data: { saved, deleted } });
}

export const PUT = withErrorHandling(PUTHandler, { route: '/api/url-translations' });
