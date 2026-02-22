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
            masked.openaiApiKey =
                String(masked.openaiApiKey).slice(0, 7) +
                '...' +
                String(masked.openaiApiKey).slice(-4);
            masked.hasOpenAIKey = true;
        } else {
            masked.hasOpenAIKey = false;
        }
        if (masked.geminiApiKey) {
            masked.geminiApiKey =
                String(masked.geminiApiKey).slice(0, 7) +
                '...' +
                String(masked.geminiApiKey).slice(-4);
            masked.hasGeminiKey = true;
        } else {
            masked.hasGeminiKey = false;
        }
        if (masked.huggingfaceApiKey) {
            masked.huggingfaceApiKey =
                String(masked.huggingfaceApiKey).slice(0, 7) +
                '...' +
                String(masked.huggingfaceApiKey).slice(-4);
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

        const newConfig = {
            enabled: body.enabled ?? existing?.enabled ?? false,
            provider: body.provider || existing?.provider || 'openai',
            openaiApiKey:
                (body.openaiApiKey && !String(body.openaiApiKey).includes('...')
                    ? body.openaiApiKey
                    : existing?.openaiApiKey) || '',
            geminiApiKey:
                (body.geminiApiKey && !String(body.geminiApiKey).includes('...')
                    ? body.geminiApiKey
                    : existing?.geminiApiKey) || '',
            huggingfaceApiKey:
                (body.huggingfaceApiKey && !String(body.huggingfaceApiKey).includes('...')
                    ? body.huggingfaceApiKey
                    : existing?.huggingfaceApiKey) || '',
            model: body.model || existing?.model || 'gpt-4o-mini',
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
