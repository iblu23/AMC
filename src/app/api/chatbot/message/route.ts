import { NextRequest } from 'next/server';
import { query, success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { checkRateLimit, getClientIp } from '@/server/utils/rateLimit';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

async function getChatbotConfig(): Promise<Record<string, unknown> | null> {
    try {
        const { rows } = await query<{ setting_value: string }>(
            "SELECT setting_value FROM site_settings WHERE setting_key = 'chatbot_config'"
        );
        if (rows[0]) return JSON.parse(rows[0].setting_value) as Record<string, unknown>;
    } catch {
        // fallback
    }
    return null;
}

async function getClinicContext(message: string): Promise<string> {
    const sections: string[] = [];
    const lowerMsg = message.toLowerCase();

    try {
        if (
            lowerMsg.includes('lekarz') ||
            lowerMsg.includes('doktor') ||
            lowerMsg.includes('zespół') ||
            lowerMsg.includes('doctor') ||
            lowerMsg.includes('team')
        ) {
            const { rows } = await query(
                'SELECT name, title, specialization FROM staff WHERE is_active = 1 ORDER BY order_index ASC LIMIT 10'
            );
            if (rows.length > 0) {
                sections.push(
                    'TEAM:\n' +
                        rows
                            .map(
                                (r) =>
                                    `- ${r.name}: ${r.title}${r.specialization ? ` (${r.specialization})` : ''}`
                            )
                            .join('\n')
                );
            }
        }

        if (
            lowerMsg.includes('zabieg') ||
            lowerMsg.includes('procedur') ||
            lowerMsg.includes('treatment') ||
            lowerMsg.includes('cena') ||
            lowerMsg.includes('price')
        ) {
            const { rows } = await query(
                'SELECT name, category, price, duration_minutes FROM procedures WHERE is_active = 1 ORDER BY category, name LIMIT 20'
            );
            if (rows.length > 0) {
                sections.push(
                    'PROCEDURES:\n' +
                        rows
                            .map(
                                (r) =>
                                    `- ${r.name} (${r.category || 'General'}): ${r.price} PLN, ${r.duration_minutes} min`
                            )
                            .join('\n')
                );
            }
        }

        if (lowerMsg.includes('usługa') || lowerMsg.includes('service')) {
            const { rows } = await query(
                'SELECT name, category, price, duration_minutes FROM services WHERE is_active = 1 ORDER BY category, name LIMIT 15'
            );
            if (rows.length > 0) {
                sections.push(
                    'SERVICES:\n' +
                        rows
                            .map(
                                (r) =>
                                    `- ${r.name} (${r.category || 'General'}): ${r.price} PLN, ${r.duration_minutes} min`
                            )
                            .join('\n')
                );
            }
        }
    } catch {
        // non-critical
    }

    try {
        const clinicKeys = ['clinic_hours', 'clinic_address', 'clinic_phone', 'clinic_email'];
        const placeholders = clinicKeys.map((_, i) => `$${i + 1}`).join(', ');
        const { rows } = await query(
            `SELECT setting_key, setting_value FROM site_settings WHERE setting_key IN (${placeholders})`,
            clinicKeys
        );
        if (rows.length > 0) {
            sections.push(
                'CLINIC INFO:\n' +
                    rows.map((r) => `- ${r.setting_key}: ${r.setting_value}`).join('\n')
            );
        }
    } catch {
        // non-critical
    }

    return sections.join('\n\n');
}

export async function POST(request: NextRequest) {
    const clientIp = getClientIp(request);
    const rateLimit = checkRateLimit({
        key: `chatbot-message:${clientIp}`,
        limit: 20,
        windowMs: 60_000,
    });

    if (!rateLimit.allowed) {
        return Response.json(
            {
                success: false,
                error: 'Too many requests. Please try again later.',
            },
            {
                status: 429,
                headers: {
                    'Retry-After': String(rateLimit.retryAfterSeconds),
                },
            }
        );
    }

    try {
        const body = (await request.json()) as {
            message?: string;
            conversationHistory?: Array<{ role: string; content?: string }>;
        };

        const userMessage = String(body.message ?? '').trim();
        if (!userMessage) {
            return error('Message is required', 400);
        }

        const config = await getChatbotConfig();
        if (!config || !config.enabled) {
            return error('Chatbot is not enabled', 503);
        }

        const provider = String(config.provider || 'gemini');
        let apiKey: string | null = null;

        if (provider === 'gemini') {
            apiKey =
                String(config.geminiApiKey || '').trim() ||
                process.env.GEMINI_API_KEY?.trim() ||
                null;
        } else if (provider === 'openai') {
            apiKey =
                String(config.openaiApiKey || '').trim() ||
                process.env.OPENAI_API_KEY?.trim() ||
                null;
        }

        if (!apiKey) {
            return error(`${provider} API key not configured`, 503);
        }

        const clinicContext = await getClinicContext(userMessage);
        const systemPrompt = String(
            config.systemPrompt ||
                'You are a helpful assistant for Art Medical Center, a luxury aesthetic medicine clinic in Szczecin, Poland.'
        );

        let reply: string;

        if (provider === 'gemini') {
            const model = String(config.model || 'gemini-2.5-flash');
            const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

            const contents = [];
            if (body.conversationHistory) {
                for (const msg of body.conversationHistory) {
                    contents.push({
                        role: msg.role === 'assistant' ? 'model' : 'user',
                        parts: [{ text: msg.content || '' }],
                    });
                }
            }

            const fullPrompt = clinicContext
                ? `${systemPrompt}\n\nCLINIC CONTEXT:\n${clinicContext}\n\nUSER: ${userMessage}`
                : `${systemPrompt}\n\nUSER: ${userMessage}`;

            contents.push({ role: 'user', parts: [{ text: fullPrompt }] });

            const res = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents,
                    generationConfig: {
                        temperature: Number(config.temperature ?? 0.7),
                        maxOutputTokens: Number(config.maxTokens ?? 1024),
                    },
                }),
            });

            if (!res.ok) {
                const err = (await res.json().catch(() => ({}))) as {
                    error?: { message?: string };
                };
                throw new Error(
                    `Gemini error ${res.status}: ${err.error?.message || res.statusText}`
                );
            }

            const data = (await res.json()) as {
                candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
            };
            reply =
                data.candidates?.[0]?.content?.parts?.[0]?.text ||
                'Sorry, I could not generate a response.';
        } else {
            const res = await fetch('https://api.openai.com/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${apiKey}`,
                },
                body: JSON.stringify({
                    model: String(config.model || 'gpt-4o-mini'),
                    messages: [
                        {
                            role: 'system',
                            content:
                                systemPrompt +
                                (clinicContext ? `\n\nCLINIC CONTEXT:\n${clinicContext}` : ''),
                        },
                        ...(body.conversationHistory || []).map((m) => ({
                            role: m.role,
                            content: m.content || '',
                        })),
                        { role: 'user', content: userMessage },
                    ],
                    temperature: Number(config.temperature ?? 0.7),
                    max_tokens: Number(config.maxTokens ?? 1024),
                }),
            });

            if (!res.ok) {
                const err = (await res.json().catch(() => ({}))) as {
                    error?: { message?: string };
                };
                throw new Error(
                    `OpenAI error ${res.status}: ${err.error?.message || res.statusText}`
                );
            }

            const data = (await res.json()) as {
                choices?: Array<{ message?: { content?: string } }>;
            };
            reply =
                data.choices?.[0]?.message?.content || 'Sorry, I could not generate a response.';
        }

        try {
            await query(
                'INSERT INTO chatbot_conversations (user_message, assistant_reply) VALUES ($1, $2)',
                [userMessage, reply]
            );
        } catch {
            // non-critical
        }

        return success({ reply, model: String(config.model || provider) });
    } catch (e) {
        log.error('Chatbot error', {
            route: '/api/chatbot/message',
            error: e,
        });
        return error(e instanceof Error ? e.message : 'Chatbot error', 500);
    }
}

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
