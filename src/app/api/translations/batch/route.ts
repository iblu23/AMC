import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { requireTranslationPermission, TRANSLATION_PERMISSIONS } from '../auth';
import { isSupportedTranslationEntity } from '../rbac';
import { withErrorHandling } from '@/lib/withErrorHandling';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

const SUPPORTED_LANGS = ['pl', 'en', 'de'];

type BatchEntity = { entity_type: string; entity_id: number };

async function POSTHandler(request: NextRequest) {
    const auth = await requireTranslationPermission(request, TRANSLATION_PERMISSIONS.READ);
    if (!auth.allowed) return auth.response;

    try {
        const body = (await request.json()) as { entities?: BatchEntity[]; lang?: string };
        const entities = body.entities ?? [];
        const lang = body.lang;

        if (!Array.isArray(entities) || entities.length === 0) {
            return NextResponse.json(
                { success: false, error: 'entities array is required' },
                { status: 400 }
            );
        }

        if (!lang || !SUPPORTED_LANGS.includes(lang)) {
            return NextResponse.json(
                { success: false, error: 'Valid lang is required (pl, en, de)' },
                { status: 400 }
            );
        }

        const sanitizedEntities = entities.filter(
            (entity) =>
                isSupportedTranslationEntity(entity.entity_type) &&
                Number.isInteger(entity.entity_id) &&
                entity.entity_id > 0
        );

        if (sanitizedEntities.length === 0) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'entities must contain at least one supported entity_type with a valid entity_id',
                },
                { status: 400 }
            );
        }

        const conditions = sanitizedEntities.map(
            (_e, i) => `(entity_type = $${i * 2 + 1} AND entity_id = $${i * 2 + 2})`
        );
        const params: (string | number)[] = sanitizedEntities.flatMap((e) => [
            e.entity_type,
            e.entity_id,
        ]);
        const langParamIdx = params.length + 1;
        params.push(lang);

        const { rows } = await query<{
            entity_type: string;
            entity_id: number;
            field_name: string;
            value: string;
        }>(
            `SELECT entity_type, entity_id, field_name, value
             FROM content_translations
             WHERE (${conditions.join(' OR ')}) AND lang = $${langParamIdx}`,
            params
        );

        const result: Record<string, Record<string, string>> = {};
        for (const row of rows) {
            const key = `${row.entity_type}:${row.entity_id}`;
            if (!result[key]) result[key] = {};
            result[key][row.field_name] = row.value;
        }

        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        log.error('Error fetching batch translations', {
            route: '/api/translations/batch',
            error,
        });
        return NextResponse.json(
            { success: false, error: 'Failed to fetch batch translations' },
            { status: 500 }
        );
    }
}

export const POST = withErrorHandling(POSTHandler, { route: '/api/translations/batch' });

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
