import { NextRequest } from 'next/server';
import jwt from 'jsonwebtoken';
import { db, success, error } from '@/db/drizzle';
import { siteSettings } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { invalidateChatbotConfigCache } from '@/lib/cache/invalidation';
import { log } from '@/lib/logger';
import { resolveHuggingFaceModel } from '@/ai/huggingface';
import { getJwtSecret } from '@/server/security/jwtSecret';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { getChatbotConfig } from '@/server/services/chatbot';
import { withErrorHandling } from '@/lib/withErrorHandling';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

type Role = 'superadmin' | 'admin' | 'staff' | string;
type JwtPayload = { id: number; email: string; role: Role; exp?: number };
type ChatbotConfigRequest = {
    enabled?: unknown;
    model?: unknown;
    systemPrompt?: unknown;
    assistantSystemPrompt?: unknown;
    maxTokens?: unknown;
    temperature?: unknown;
    welcomeMessage?: unknown;
    huggingfaceApiKey?: unknown;
    huggingfaceApiKeys?: unknown;
};

function asFiniteNumber(value: unknown): number | null {
    const normalized = typeof value === 'number' ? value : Number(value);
    return Number.isFinite(normalized) ? normalized : null;
}

function asSafeString(value: unknown, fallback = ''): string {
    if (typeof value !== 'string') return fallback;
    return value;
}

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
        const body = (await request.json()) as ChatbotConfigRequest;
        const existing = await getChatbotConfig();

        const provider = 'huggingface' as ChatbotProvider;
        const requestedModel = body.model ?? existing?.model;

        const maxTokens =
            asFiniteNumber(body.maxTokens) ?? asFiniteNumber(existing?.maxTokens) ?? 500;
        const temperature =
            asFiniteNumber(body.temperature) ?? asFiniteNumber(existing?.temperature) ?? 0.7;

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
            huggingfaceApiKey: String(
                (body.huggingfaceApiKey && !String(body.huggingfaceApiKey).includes('...')
                    ? body.huggingfaceApiKey
                    : existing?.huggingfaceApiKey) || ''
            ),
            model: resolveHuggingFaceModel(requestedModel),
            systemPrompt: asSafeString(body.systemPrompt, existing?.systemPrompt ?? ''),
            assistantSystemPrompt: asSafeString(
                body.assistantSystemPrompt,
                existing?.assistantSystemPrompt ?? ''
            ),
            maxTokens,
            temperature,
            welcomeMessage: asSafeString(
                body.welcomeMessage,
                asSafeString(existing?.welcomeMessage, DEFAULT_CONFIG.welcomeMessage)
            ),
        };

        const value = JSON.stringify(newConfig);
        const existingRow = await db
            .select({ id: siteSettings.id })
            .from(siteSettings)
            .where(eq(siteSettings.key, 'chatbot_config'))
            .limit(1);

        if (existingRow[0]) {
            await db
                .update(siteSettings)
                .set({ value, updatedAt: new Date() })
                .where(eq(siteSettings.key, 'chatbot_config'));
        } else {
            await db.insert(siteSettings).values({ key: 'chatbot_config', value });
        }

        try {
            invalidateChatbotConfigCache();
        } catch (cacheError) {
            log.warn('Chatbot config saved but cache invalidation failed', {
                route: '/api/chatbot/config',
                error: cacheError,
            });
        }

        const responseConfig = {
            ...newConfig,
            huggingfaceApiKey: newConfig.huggingfaceApiKey
                ? maskKey(newConfig.huggingfaceApiKey)
                : '',
            hasHuggingFaceKey: Boolean(newConfig.huggingfaceApiKey),
        };

        return success(responseConfig);
    } catch (e) {
        if ((e as { name?: string }).name === 'DatabaseCircuitOpenError') {
            log.warn('Chatbot config save blocked — database circuit breaker open', {
                route: '/api/chatbot/config',
            });
            return error('Service temporarily unavailable', 503);
        }
        const errorMessage = e instanceof Error ? e.message : String(e);
        const errorCause =
            e instanceof Error && (e as Error & { cause?: unknown }).cause != null
                ? String((e as Error & { cause?: unknown }).cause)
                : undefined;
        log.error('Error updating chatbot config', {
            route: '/api/chatbot/config',
            error: errorMessage,
            ...(errorCause !== undefined ? { cause: errorCause } : {}),
        });
        return error('Failed to update chatbot configuration', 500);
    }
}

export const PUT = withErrorHandling(PUTHandler, { route: '/api/chatbot/config' });

export const POST = methodNotAllowed('POST');
export const DELETE = methodNotAllowed('DELETE');
