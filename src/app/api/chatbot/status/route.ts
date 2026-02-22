import { query, success } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
    try {
        const { rows } = await query(
            "SELECT setting_value FROM site_settings WHERE setting_key = 'chatbot_config'"
        );

        if (rows[0]?.setting_value) {
            const config = JSON.parse(rows[0].setting_value);
            return success({
                enabled: config.enabled ?? false,
                welcomeMessage: config.welcomeMessage || null,
            });
        }

        return success({ enabled: false, welcomeMessage: null });
    } catch {
        // Non-critical — chatbot falls back to disabled
        return success({ enabled: false, welcomeMessage: null });
    }
}
