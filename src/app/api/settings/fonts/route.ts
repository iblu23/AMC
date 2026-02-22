import { query, success } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
    try {
        const { rows } = await query(
            "SELECT setting_value FROM site_settings WHERE setting_key = 'font_config'"
        );

        if (rows[0]?.setting_value) {
            const config = JSON.parse(rows[0].setting_value);
            return success(config);
        }

        // Return default font config if not set in DB
        return success(null);
    } catch (e) {
        console.error('Error fetching font settings:', e);
        // Non-critical — return null so frontend uses defaults
        return success(null);
    }
}
