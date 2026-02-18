import { prisma } from '@/lib/prisma';
import { successResponse, handleApiError } from '@/lib/api-helpers';

export async function GET() {
    try {
        const configRow = await prisma.siteSetting.findUnique({
            where: { settingKey: 'chatbot_config' },
        });
        let enabled = false;
        let welcomeMessage = 'Witaj! Jak mogę Ci pomóc?';
        if (configRow) {
            try {
                const config = JSON.parse(configRow.settingValue);
                enabled = !!config.enabled;
                if (config.welcomeMessage) welcomeMessage = config.welcomeMessage;
            } catch {
                /* defaults */
            }
        }
        return successResponse({ enabled, welcomeMessage });
    } catch (error) {
        return handleApiError(error);
    }
}
