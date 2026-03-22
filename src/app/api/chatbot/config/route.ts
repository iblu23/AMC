import { NextRequest } from 'next/server';
import jwt from 'jsonwebtoken';
import { query, success, error } from '@/db/drizzle';
import { invalidateChatbotConfigCache } from '@/lib/cache/invalidation';
import { log } from '@/lib/logger';
import { getJwtSecret } from '@/server/security/jwtSecret';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { getChatbotConfig } from '@/server/services/chatbot';
import { withErrorHandling } from '@/lib/withErrorHandling';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

type Role = 'superadmin' | 'admin' | 'staff' | string;
type JwtPayload = { id: number; email: string; role: Role; exp?: number };

function verifyAdmin(authHeader?: string | null): JwtPayload | null {
    const jwtSecret = getJwtSecret({
        context: 'api-chatbot-config-verify-admin',
        allowDevelopmentFallback: true,
        throwOnMissingInProduction: false,
    });

    if (!authHeader?.startsWith('Bearer ')) return null;
    const token = authHeader.split(' ')[1];
    if (!jwtSecret) return null;
    try {
        const payload = jwt.verify(token, jwtSecret) as JwtPayload;
        if (payload.role === 'superadmin' || payload.role === 'admin') return payload;
        return null;
    } catch {
        return null;
    }
}

const DEFAULT_CONFIG = {
    enabled: false,
    provider: 'huggingface',
    model: 'Qwen/Qwen2.5-72B-Instruct',
    systemPrompt: '',
    assistantSystemPrompt: '',
    maxTokens: 500,
    temperature: 0.7,
    welcomeMessage: 'Witaj! 👋 Jestem asystentem Art Medical Center. Jak mogę Ci pomóc?',
    hasHuggingFaceKey: false,
};

type ChatbotProvider = 'huggingface';
const DEFAULT_HUGGINGFACE_MODEL = 'Qwen/Qwen2.5-72B-Instruct';

function resolveModelForProvider(provider: ChatbotProvider, rawModel: unknown): string {
    const model = String(rawModel ?? '').trim();
    if (!model) return DEFAULT_HUGGINGFACE_MODEL;

    if (model === 'mistralai/Mistral-7B-Instruct-v0.3') {
        return DEFAULT_HUGGINGFACE_MODEL;
    }

    if (provider === 'huggingface' && !model.includes('/')) {
        return DEFAULT_HUGGINGFACE_MODEL;
    }

    return model;
}

function maskKey(value: string): string {
    if (value.length <= 11) return '***';
    return value.slice(0, 7) + '...' + value.slice(-4);
}

async function GETHandler(request: NextRequest) {
    const user = verifyAdmin(request.headers.get('authorization'));
    if (!user) return error('Unauthorized', 401);

    try {
        const config = await getChatbotConfig();
        if (!config) return success(DEFAULT_CONFIG);

        // Mask API keys
        const masked = { ...config } as Record<string, unknown>;
        if (masked.huggingfaceApiKey) {
            masked.huggingfaceApiKey = maskKey(String(masked.huggingfaceApiKey));
            masked.hasHuggingFaceKey = true;
        } else {
            masked.hasHuggingFaceKey = false;
        }

        return success(masked);
    } catch (e) {
        log.error('Error fetching chatbot config', {
            route: '/api/chatbot/config',
            error: e,
        });
        return error('Failed to fetch chatbot configuration', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: '/api/chatbot/config' });

async function PUTHandler(request: NextRequest) {
    const user = verifyAdmin(request.headers.get('authorization'));
    if (!user) return error('Unauthorized', 401);

    try {
        const body = (await request.json()) as Record<string, unknown>;
        const existing = await getChatbotConfig();

        const provider = 'huggingface' as ChatbotProvider;
        const requestedModel = body.model ?? existing?.model;

        const newConfig = {
            enabled: body.enabled ?? existing?.enabled ?? false,
            provider,
            huggingfaceApiKeys: Array.isArray(body.huggingfaceApiKeys)
                ? (body.huggingfaceApiKeys as unknown[])
                      .map((key) => String(key ?? '').trim())
                      .filter(Boolean)
                : Array.isArray(existing?.huggingfaceApiKeys)
                  ? (existing.huggingfaceApiKeys as unknown[])
                        .map((key) => String(key ?? '').trim())
                        .filter(Boolean)
                  : [],
            huggingfaceApiKey:
                (body.huggingfaceApiKey && !String(body.huggingfaceApiKey).includes('...')
                    ? body.huggingfaceApiKey
                    : existing?.huggingfaceApiKey) || '',
            model: resolveModelForProvider(provider, requestedModel),
            systemPrompt: body.systemPrompt || existing?.systemPrompt || '',
            assistantSystemPrompt:
                body.assistantSystemPrompt || existing?.assistantSystemPrompt || '',
            maxTokens: body.maxTokens || existing?.maxTokens || 500,
            temperature: body.temperature ?? existing?.temperature ?? 0.7,
            welcomeMessage:
                body.welcomeMessage ?? existing?.welcomeMessage ?? DEFAULT_CONFIG.welcomeMessage,
        };

        const value = JSON.stringify(newConfig);
        const { rows } = await query(
            "SELECT id FROM site_settings WHERE setting_key = 'chatbot_config'"
        );

        if (rows[0]) {
            await query(
                "UPDATE site_settings SET setting_value = $1, updated_by = $2, updated_at = CURRENT_TIMESTAMP WHERE setting_key = 'chatbot_config'",
                [value, user.id]
            );
        } else {
            await query(
                "INSERT INTO site_settings (setting_key, setting_value, updated_by) VALUES ('chatbot_config', $1, $2)",
                [value, user.id]
            );
        }

        invalidateChatbotConfigCache();

        return success({ message: 'Chatbot configuration updated successfully' });
    } catch (e) {
        log.error('Error updating chatbot config', {
            route: '/api/chatbot/config',
            error: e,
        });
        return error('Failed to update chatbot configuration', 500);
    }
}

export const PUT = withErrorHandling(PUTHandler, { route: '/api/chatbot/config' });

export const POST = methodNotAllowed('POST');
export const DELETE = methodNotAllowed('DELETE');
