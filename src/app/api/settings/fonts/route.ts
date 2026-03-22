import { NextRequest } from 'next/server';
import { query, success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { DEFAULT_FONT_CONFIG, normalizeFontConfig } from '@/config/fonts';
import { requireImagesManage } from '../../gallery-sections/auth';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

async function GETHandler() {
    try {
        const { rows } = await query(
            "SELECT setting_value FROM site_settings WHERE setting_key = 'font_config'"
        );

        if (rows[0]?.setting_value) {
            const config = normalizeFontConfig(JSON.parse(rows[0].setting_value));
            return success(config);
        }

        // Return default font config if not set in DB
        return success(DEFAULT_FONT_CONFIG);
    } catch (e) {
        log.error('Error fetching font settings', {
            route: '/api/settings/fonts',
            error: e,
        });
        return success(DEFAULT_FONT_CONFIG);
    }
}

export const GET = withErrorHandling(GETHandler, { route: '/api/settings/fonts' });

async function PUTHandler(request: NextRequest) {
    const auth = await requireImagesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const body = await request.json();
        const normalizedConfig = normalizeFontConfig(body);
        const configJson = JSON.stringify(normalizedConfig);

        const { rows: existingRows } = await query(
            "SELECT id FROM site_settings WHERE setting_key = 'font_config'"
        );

        if (existingRows[0]) {
            await query(
                "UPDATE site_settings SET setting_value = $1 WHERE setting_key = 'font_config'",
                [configJson]
            );
        } else {
            await query(
                "INSERT INTO site_settings (setting_key, setting_value) VALUES ('font_config', $1)",
                [configJson]
            );
        }

        return success(normalizedConfig);
    } catch (e) {
        log.error('Error updating font settings', {
            route: '/api/settings/fonts',
            error: e,
        });
        return error('Failed to update font settings', 500);
    }
}

export const PUT = withErrorHandling(PUTHandler, { route: '/api/settings/fonts' });

export const POST = methodNotAllowed('POST');
export const DELETE = methodNotAllowed('DELETE');
