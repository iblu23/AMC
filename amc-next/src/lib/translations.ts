import { prisma } from './prisma';

const SUPPORTED_LANGS = ['pl', 'en', 'de'] as const;
type Lang = (typeof SUPPORTED_LANGS)[number];

const TRANSLATABLE_FIELDS: Record<string, string[]> = {
    staff: ['name', 'title', 'specialization', 'bio'],
    procedures: ['name', 'description', 'requirements', 'category', 'subcategory', 'price_text'],
    news: ['title', 'excerpt', 'content'],
    services: ['name', 'description', 'category'],
    procedure_steps: ['title', 'instructions'],
    gallery_sections: ['title', 'description'],
};

export function isValidLang(lang: string | null | undefined): lang is Lang {
    return !!lang && SUPPORTED_LANGS.includes(lang as Lang);
}

export async function applyTranslationsToRow<T extends Record<string, unknown>>(
    row: T,
    entityType: string,
    lang?: string | null
): Promise<T> {
    if (!lang || lang === 'pl' || !isValidLang(lang)) return row;

    const entityId = row.id as number;
    if (!entityId) return row;

    const fields = TRANSLATABLE_FIELDS[entityType];
    if (!fields) return row;

    const translations = await prisma.contentTranslation.findMany({
        where: {
            entityType,
            entityId,
            lang,
            fieldName: { in: fields },
        },
    });

    const result = { ...row };
    for (const t of translations) {
        if (t.value && t.fieldName in result) {
            (result as Record<string, unknown>)[t.fieldName] = t.value;
        }
    }
    return result;
}

export async function applyTranslationsToRows<T extends Record<string, unknown>>(
    rows: T[],
    entityType: string,
    lang?: string | null
): Promise<T[]> {
    if (!lang || lang === 'pl' || !isValidLang(lang) || rows.length === 0) return rows;

    const fields = TRANSLATABLE_FIELDS[entityType];
    if (!fields) return rows;

    const entityIds = rows.map((r) => r.id as number).filter(Boolean);
    if (entityIds.length === 0) return rows;

    const translations = await prisma.contentTranslation.findMany({
        where: {
            entityType,
            entityId: { in: entityIds },
            lang,
            fieldName: { in: fields },
        },
    });

    const translationMap = new Map<string, string>();
    for (const t of translations) {
        translationMap.set(`${t.entityId}:${t.fieldName}`, t.value);
    }

    return rows.map((row) => {
        const result = { ...row };
        const id = row.id as number;
        for (const field of fields) {
            const value = translationMap.get(`${id}:${field}`);
            if (value && field in result) {
                (result as Record<string, unknown>)[field] = value;
            }
        }
        return result;
    });
}

export { SUPPORTED_LANGS, TRANSLATABLE_FIELDS };
export type { Lang };
