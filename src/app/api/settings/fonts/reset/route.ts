import { NextRequest } from 'next/server';
import { query, success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { DEFAULT_FONT_CONFIG } from '@/config/fonts';
import { requireImagesManage } from '../../../gallery-sections/auth';
import { methodNotAllowed } from '../../../_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

async function POSTHandler(request: NextRequest) {
    const auth = await requireImagesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        await query("DELETE FROM site_settings WHERE setting_key = 'font_config'");
        return success(DEFAULT_FONT_CONFIG, { message: 'Font settings reset to defaults' });
    } catch (e) {
        log.error('Error resetting font settings', {
            route: '/api/settings/fonts/reset',
            error: e,
        });
        return error('Failed to reset font settings', 500);
    }
}

export const POST = withErrorHandling(POSTHandler, { route: '/api/settings/fonts/reset' });

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
