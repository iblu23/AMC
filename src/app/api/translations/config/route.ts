import { NextResponse } from 'next/server';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

const SUPPORTED_LANGS = ['pl', 'en', 'de'] as const;
const LANG_NAMES: Record<(typeof SUPPORTED_LANGS)[number], string> = {
    pl: 'Polish',
    en: 'English',
    de: 'German',
};

const TRANSLATABLE_FIELDS: Record<string, string[]> = {
    staff: [
        'name',
        'title',
        'specialization',
        'specialties',
        'top_skills',
        'achievements',
        'patient_style',
        'groups_clubs',
        'best_procedures',
        'bio',
    ],
    procedures: [
        'name',
        'description',
        'detailed_description',
        'requirements',
        'preparations',
        'contraindications',
        'adverse_events',
        'category',
        'subcategory',
        'price_text',
    ],
    news: ['title', 'excerpt', 'content'],
    services: ['name', 'description', 'category'],
    procedure_steps: ['title', 'instructions'],
    gallery_sections: ['title', 'description'],
};

export async function GET() {
    return NextResponse.json({
        success: true,
        data: {
            supported_languages: SUPPORTED_LANGS.map((code) => ({ code, name: LANG_NAMES[code] })),
            translatable_fields: TRANSLATABLE_FIELDS,
        },
    });
}

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
