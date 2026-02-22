import { log } from '@/lib/logger';
import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/db/drizzle';
import { requireAdmin } from '../../auth';
import { SUPPORTED_LANGS, TRANSLATABLE_FIELDS } from '../../constants';
import { methodNotAllowed } from '../../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function GET(
    request: NextRequest,
    { params }: { params: { entityType: string; entityId: string } }
) {
    try {
        const { entityType, entityId } = params;
        const lang = request.nextUrl.searchParams.get('lang');

        let sql = 'SELECT * FROM content_translations WHERE entity_type = $1 AND entity_id = $2';
        const queryParams: (string | number)[] = [entityType, Number(entityId)];

        if (lang && SUPPORTED_LANGS.includes(lang as (typeof SUPPORTED_LANGS)[number])) {
            sql += ' AND lang = $3';
            queryParams.push(lang);
        }

        sql += ' ORDER BY lang, field_name';

        const { rows } = await query<{
            lang: string;
            field_name: string;
            value: string;
            auto_translated: number | boolean;
        }>(sql, queryParams);

        const grouped: Record<
            string,
            Record<string, { value: string; auto_translated: boolean }>
        > = {};
        for (const row of rows) {
            if (!grouped[row.lang]) grouped[row.lang] = {};
            grouped[row.lang][row.field_name] = {
                value: row.value,
                auto_translated: Boolean(row.auto_translated),
            };
        }

        return NextResponse.json({ success: true, data: grouped });
    } catch (error) {
        log.error('Error fetching translations', {
            error,
            route: '/api/translations/[entityType]/[entityId]',
        });
        return NextResponse.json(
            { success: false, error: 'Failed to fetch translations' },
            { status: 500 }
        );
    }
}

export async function PUT(
    request: NextRequest,
    { params }: { params: { entityType: string; entityId: string } }
) {
    const auth = await requireAdmin(request);
    if (!auth.allowed) return auth.response;

    try {
        const { entityType, entityId } = params;
        const body = (await request.json()) as {
            translations?: Record<string, Record<string, string | number | null | undefined>>;
        };

        if (!body.translations || typeof body.translations !== 'object') {
            return NextResponse.json(
                { success: false, error: 'translations object is required' },
                { status: 400 }
            );
        }

        const allowedFields = TRANSLATABLE_FIELDS[entityType];
        if (!allowedFields) {
            return NextResponse.json(
                { success: false, error: `Unknown entity type: ${entityType}` },
                { status: 400 }
            );
        }

        let savedCount = 0;
        for (const [lang, fields] of Object.entries(body.translations)) {
            if (!SUPPORTED_LANGS.includes(lang as (typeof SUPPORTED_LANGS)[number])) continue;

            for (const [fieldName, value] of Object.entries(fields || {})) {
                if (!allowedFields.includes(fieldName)) continue;

                if (value === null || value === undefined || String(value) === '') {
                    await query(
                        `DELETE FROM content_translations
                         WHERE entity_type = $1 AND entity_id = $2 AND field_name = $3 AND lang = $4`,
                        [entityType, Number(entityId), fieldName, lang]
                    );
                    continue;
                }

                await query(
                    `INSERT INTO content_translations (entity_type, entity_id, field_name, lang, value, auto_translated, updated_at)
                     VALUES ($1, $2, $3, $4, $5, 0, CURRENT_TIMESTAMP)
                     ON CONFLICT (entity_type, entity_id, field_name, lang)
                     DO UPDATE SET value = $5, auto_translated = 0, updated_at = CURRENT_TIMESTAMP`,
                    [entityType, Number(entityId), fieldName, lang, String(value)]
                );
                savedCount += 1;
            }
        }

        return NextResponse.json({ success: true, message: `Saved ${savedCount} translations` });
    } catch (error) {
        log.error('Error saving translations', {
            error,
            route: '/api/translations/[entityType]/[entityId]',
        });
        return NextResponse.json(
            { success: false, error: 'Failed to save translations' },
            { status: 500 }
        );
    }
}

export async function DELETE(
    request: NextRequest,
    { params }: { params: { entityType: string; entityId: string } }
) {
    const auth = await requireAdmin(request);
    if (!auth.allowed) return auth.response;

    try {
        const { entityType, entityId } = params;
        await query('DELETE FROM content_translations WHERE entity_type = $1 AND entity_id = $2', [
            entityType,
            Number(entityId),
        ]);

        return NextResponse.json({ success: true, message: 'Translations deleted' });
    } catch (error) {
        log.error('Error deleting translations', {
            error,
            route: '/api/translations/[entityType]/[entityId]',
        });
        return NextResponse.json(
            { success: false, error: 'Failed to delete translations' },
            { status: 500 }
        );
    }
}

export const POST = methodNotAllowed('POST');
