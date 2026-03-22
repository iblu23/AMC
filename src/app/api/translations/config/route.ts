import { NextRequest, NextResponse } from 'next/server';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { LANG_NAMES, SUPPORTED_LANGS, TRANSLATABLE_FIELDS } from '../constants';
import { requireTranslationPermission, TRANSLATION_PERMISSIONS } from '../auth';
import { withErrorHandling } from '@/lib/withErrorHandling';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

async function GETHandler(request: NextRequest) {
    const auth = await requireTranslationPermission(request, TRANSLATION_PERMISSIONS.READ);
    if (!auth.allowed) return auth.response;

    return NextResponse.json({
        success: true,
        data: {
            supported_languages: SUPPORTED_LANGS.map((code) => ({ code, name: LANG_NAMES[code] })),
            translatable_fields: TRANSLATABLE_FIELDS,
        },
    });
}

export const GET = withErrorHandling(GETHandler, { route: '/api/translations/config' });

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
