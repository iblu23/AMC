import { NextRequest } from 'next/server';
import jwt from 'jsonwebtoken';
import { query, success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

const JWT_SECRET = process.env.JWT_SECRET;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';
const EFFECTIVE_JWT_SECRET =
    JWT_SECRET || (IS_PRODUCTION ? null : 'dev-only-insecure-fallback-do-not-use-in-production');

type Role = 'superadmin' | 'admin' | 'staff' | string;
type JwtPayload = { id: number; email: string; role: Role; exp?: number };

function verifyAdmin(authHeader?: string | null): JwtPayload | null {
    if (!authHeader?.startsWith('Bearer ')) return null;
    const token = authHeader.split(' ')[1];
    if (!EFFECTIVE_JWT_SECRET) return null;
    try {
        const payload = jwt.verify(token, EFFECTIVE_JWT_SECRET) as JwtPayload;
        if (payload.role === 'superadmin' || payload.role === 'admin') return payload;
        return null;
    } catch {
        return null;
    }
}

const DEFAULT_CONFIG = {
    enabled: false,
    provider: 'openai',
    model: 'gpt-4o-mini',
    systemPrompt: '',
    maxTokens: 500,
    temperature: 0.7,
    welcomeMessage: 'Witaj! 👋 Jestem asystentem Art Medical Center. Jak mogę Ci pomóc?',
    hasOpenAIKey: false,
    hasGeminiKey: false,
    hasHuggingFaceKey: false,
    geminiMemoryEnabled: false,
};

type ChatbotProvider = 'openai' | 'gemini' | 'huggingface';

const DEFAULT_MODEL_BY_PROVIDER: Record<ChatbotProvider, string> = {
    openai: 'gpt-4o-mini',
    gemini: 'gemini-2.5-flash',
    huggingface: 'mistralai/Mistral-7B-Instruct-v0.3',
};

function normalizeProvider(value: unknown, fallback: ChatbotProvider = 'openai'): ChatbotProvider {
    if (value === 'openai' || value === 'gemini' || value === 'huggingface') return value;
    return fallback;
}

function resolveModelForProvider(provider: ChatbotProvider, rawModel: unknown): string {
    const model = String(rawModel ?? '').trim();
    if (!model) return DEFAULT_MODEL_BY_PROVIDER[provider];

    if (provider === 'openai' && model.startsWith('gemini-')) {
        return DEFAULT_MODEL_BY_PROVIDER.openai;
    }

    if (provider === 'gemini' && model.startsWith('gpt-')) {
        return DEFAULT_MODEL_BY_PROVIDER.gemini;
    }

    if (provider === 'huggingface' && (model.startsWith('gpt-') || model.startsWith('gemini-'))) {
        return DEFAULT_MODEL_BY_PROVIDER.huggingface;
    }

    return model;
}

function parseKeyPoolInput(value: unknown): string[] {
    if (Array.isArray(value)) {
        return value.map((item) => String(item ?? '').trim()).filter(Boolean);
    }
    if (typeof value === 'string') {
        return value
            .split(/[\n,;]+/)
            .map((item) => item.trim())
            .filter(Boolean);
    }
    return [];
}

function maskKey(value: string): string {
    if (value.length <= 11) return '***';
    return value.slice(0, 7) + '...' + value.slice(-4);
}

async function getConfig() {
    const { rows } = await query(
        "SELECT setting_value FROM site_settings WHERE setting_key = 'chatbot_config'"
    );
    if (!rows[0]?.setting_value) return null;
    return JSON.parse(rows[0].setting_value) as Record<string, unknown>;
}

export async function GET(request: NextRequest) {
    const user = verifyAdmin(request.headers.get('authorization'));
    if (!user) return error('Unauthorized', 401);

    try {
        const config = await getConfig();
        if (!config) return success(DEFAULT_CONFIG);

        // Mask API keys
        const masked = { ...config } as Record<string, unknown>;
        if (masked.openaiApiKey) {
            masked.openaiApiKey = maskKey(String(masked.openaiApiKey));
            masked.hasOpenAIKey = true;
        } else {
            masked.hasOpenAIKey = false;
        }
        if (Array.isArray(masked.openaiApiKeys)) {
            const keys = (masked.openaiApiKeys as unknown[])
                .map((key) => String(key ?? '').trim())
                .filter(Boolean);
            masked.openaiApiKeys = keys.map(maskKey);
            if (keys.length > 0) masked.hasOpenAIKey = true;
        }
        if (masked.geminiApiKey) {
            masked.geminiApiKey = maskKey(String(masked.geminiApiKey));
            masked.hasGeminiKey = true;
        } else {
            masked.hasGeminiKey = false;
        }
        if (Array.isArray(masked.geminiApiKeys)) {
            const keys = (masked.geminiApiKeys as unknown[])
                .map((key) => String(key ?? '').trim())
                .filter(Boolean);
            masked.geminiApiKeys = keys.map(maskKey);
            if (keys.length > 0) masked.hasGeminiKey = true;
        }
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

export async function PUT(request: NextRequest) {
    const user = verifyAdmin(request.headers.get('authorization'));
    if (!user) return error('Unauthorized', 401);

    try {
        const body = (await request.json()) as Record<string, unknown>;
        const existing = await getConfig();

        const incomingOpenAiKeys = parseKeyPoolInput(body.openaiApiKeys);
        const existingOpenAiKeys = parseKeyPoolInput(existing?.openaiApiKeys);
        const incomingGeminiKeys = parseKeyPoolInput(body.geminiApiKeys);
        const existingGeminiKeys = parseKeyPoolInput(existing?.geminiApiKeys);

        const provider = normalizeProvider(body.provider, normalizeProvider(existing?.provider));
        const requestedModel = body.model ?? existing?.model;

        const newConfig = {
            enabled: body.enabled ?? existing?.enabled ?? false,
            provider,
            openaiApiKey:
                (body.openaiApiKey && !String(body.openaiApiKey).includes('...')
                    ? body.openaiApiKey
                    : existing?.openaiApiKey) || '',
            geminiApiKey:
                (body.geminiApiKey && !String(body.geminiApiKey).includes('...')
                    ? body.geminiApiKey
                    : existing?.geminiApiKey) || '',
            openaiApiKeys: incomingOpenAiKeys.length > 0 ? incomingOpenAiKeys : existingOpenAiKeys,
            geminiApiKeys: incomingGeminiKeys.length > 0 ? incomingGeminiKeys : existingGeminiKeys,
            huggingfaceApiKey:
                (body.huggingfaceApiKey && !String(body.huggingfaceApiKey).includes('...')
                    ? body.huggingfaceApiKey
                    : existing?.huggingfaceApiKey) || '',
            model: resolveModelForProvider(provider, requestedModel),
            systemPrompt: body.systemPrompt || existing?.systemPrompt || '',
            maxTokens: body.maxTokens || existing?.maxTokens || 500,
            temperature: body.temperature ?? existing?.temperature ?? 0.7,
            welcomeMessage:
                body.welcomeMessage ?? existing?.welcomeMessage ?? DEFAULT_CONFIG.welcomeMessage,
            geminiMemoryEnabled: body.geminiMemoryEnabled ?? existing?.geminiMemoryEnabled ?? false,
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

        return success({ message: 'Chatbot configuration updated successfully' });
    } catch (e) {
        log.error('Error updating chatbot config', {
            route: '/api/chatbot/config',
            error: e,
        });
        return error('Failed to update chatbot configuration', 500);
    }
}

export const POST = methodNotAllowed('POST');
export const DELETE = methodNotAllowed('DELETE');
