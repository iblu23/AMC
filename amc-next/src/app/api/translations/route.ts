import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { successResponse, errorResponse, handleApiError } from '@/lib/api-helpers';

const SUPPORTED_LANGS = ['pl', 'en', 'de'];

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = request.nextUrl;
        const entityType = searchParams.get('entity_type');
        const entityId = searchParams.get('entity_id');
        const lang = searchParams.get('lang');

        if (!entityType || !entityId) {
            return errorResponse('entity_type and entity_id are required', 400);
        }

        const where: Record<string, unknown> = {
            entityType,
            entityId: parseInt(entityId),
        };

        if (lang && SUPPORTED_LANGS.includes(lang)) {
            where.lang = lang;
        }

        const translations = await prisma.contentTranslation.findMany({
            where,
            orderBy: [{ lang: 'asc' }, { fieldName: 'asc' }],
        });

        const grouped: Record<
            string,
            Record<string, { value: string; auto_translated: boolean }>
        > = {};
        for (const row of translations) {
            if (!grouped[row.lang]) grouped[row.lang] = {};
            grouped[row.lang][row.fieldName] = {
                value: row.value,
                auto_translated: !!row.autoTranslated,
            };
        }

        return successResponse(grouped);
    } catch (error) {
        return handleApiError(error);
    }
}

export async function POST(request: NextRequest) {
    try {
        requireAdmin(request);
        const body = await request.json();
        const { entity_type, entity_id, lang, translations } = body;

        if (!entity_type || !entity_id || !lang || !translations) {
            return errorResponse(
                'entity_type, entity_id, lang, and translations are required',
                400
            );
        }

        if (!SUPPORTED_LANGS.includes(lang)) {
            return errorResponse('Invalid language', 400);
        }

        const results = [];
        for (const [fieldName, value] of Object.entries(translations)) {
            const result = await prisma.contentTranslation.upsert({
                where: {
                    entityType_entityId_fieldName_lang: {
                        entityType: entity_type,
                        entityId: parseInt(entity_id),
                        fieldName,
                        lang,
                    },
                },
                update: {
                    value: value as string,
                    updatedAt: new Date(),
                },
                create: {
                    entityType: entity_type,
                    entityId: parseInt(entity_id),
                    fieldName,
                    lang,
                    value: value as string,
                },
            });
            results.push(result);
        }

        return successResponse(results);
    } catch (error) {
        return handleApiError(error);
    }
}
