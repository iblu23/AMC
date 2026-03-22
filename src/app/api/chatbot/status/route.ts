import { success } from '@/db/drizzle';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { getChatbotConfig } from '@/server/services/chatbot';
import { withErrorHandling } from '@/lib/withErrorHandling';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

async function GETHandler() {
    try {
        const config = await getChatbotConfig();

        if (config) {
            return success({
                enabled: config.enabled ?? false,
                welcomeMessage:
                    typeof config.welcomeMessage === 'string' ? config.welcomeMessage : null,
            });
        }

        return success({ enabled: false, welcomeMessage: null });
    } catch {
        // Non-critical — chatbot falls back to disabled
        return success({ enabled: false, welcomeMessage: null });
    }
}

export const GET = withErrorHandling(GETHandler, { route: '/api/chatbot/status' });

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
