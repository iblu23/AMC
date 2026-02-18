import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { successResponse, errorResponse, handleApiError } from '@/lib/api-helpers';

const DEFAULT_SYSTEM_PROMPT =
    'You are an AI assistant for Art Medical Center (AMC), a luxury plastic surgery and aesthetic medicine clinic in Szczecin, Poland. Respond in the same language the user writes in. Keep answers short, professional, and warm.';

async function getClinicContext(userMessage: string) {
    const context: string[] = [];
    const lower = userMessage.toLowerCase();

    const settings = await prisma.siteSetting.findMany({
        where: {
            settingKey: { in: ['clinic_hours', 'clinic_address', 'clinic_phone', 'clinic_email'] },
        },
    });
    if (settings.length > 0) {
        context.push('=== Clinic Info ===');
        for (const s of settings) context.push(`${s.settingKey}: ${s.settingValue}`);
    }

    const staffKw = [
        'staff',
        'doctor',
        'surgeon',
        'lekarz',
        'chirurg',
        'zespół',
        'team',
        'kto',
        'dr',
    ];
    if (staffKw.some((k) => lower.includes(k)) || lower.length < 20) {
        const staff = await prisma.staff.findMany({
            where: { isActive: 1 },
            take: 20,
            orderBy: { orderIndex: 'asc' },
        });
        if (staff.length) {
            context.push('\n=== Staff ===');
            for (const s of staff)
                context.push(
                    `- ${s.name} — ${s.title}${s.specialization ? ` | ${s.specialization}` : ''}`
                );
        }
    }

    const procKw = ['procedure', 'treatment', 'zabieg', 'surgery', 'price', 'cen', 'koszt', 'ile'];
    if (procKw.some((k) => lower.includes(k)) || lower.length < 20) {
        const procs = await prisma.procedure.findMany({
            where: { isActive: 1 },
            take: 30,
            orderBy: { category: 'asc' },
        });
        if (procs.length) {
            context.push('\n=== Procedures ===');
            for (const p of procs)
                context.push(
                    `- ${p.name} (${p.category || 'General'}) — ${p.priceText || `${p.price} PLN`}`
                );
        }
    }

    return context.join('\n');
}

export async function POST(request: NextRequest) {
    try {
        const { message, session_id } = await request.json();
        if (!message) return errorResponse('Message is required', 400);

        const configRow = await prisma.siteSetting.findUnique({
            where: { settingKey: 'chatbot_config' },
        });
        let config = {
            enabled: false,
            model: 'gpt-4o-mini',
            systemPrompt: DEFAULT_SYSTEM_PROMPT,
            maxTokens: 500,
            temperature: 0.7,
        };
        if (configRow) {
            try {
                config = { ...config, ...JSON.parse(configRow.settingValue) };
            } catch {
                /* use defaults */
            }
        }

        if (!config.enabled) return errorResponse('Chatbot is disabled', 503);

        const apiKey = process.env.OPENAI_API_KEY;
        if (!apiKey) return errorResponse('Chatbot API key not configured', 503);

        const clinicContext = await getClinicContext(message);

        // Get conversation history
        const sid = session_id || 'default';
        const history = await prisma.chatbotMemory.findMany({
            where: { sessionId: sid },
            orderBy: { createdAt: 'desc' },
            take: 10,
        });
        history.reverse();

        const messages = [
            { role: 'system' as const, content: `${config.systemPrompt}\n\n${clinicContext}` },
            ...history.map((h) => ({ role: h.role as 'user' | 'assistant', content: h.content })),
            { role: 'user' as const, content: message },
        ];

        const res = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
            body: JSON.stringify({
                model: config.model,
                messages,
                max_tokens: config.maxTokens,
                temperature: config.temperature,
            }),
        });

        const data = await res.json();
        const reply =
            data.choices?.[0]?.message?.content || 'Sorry, I could not generate a response.';

        // Save to memory and conversation log
        await Promise.all([
            prisma.chatbotMemory.create({
                data: { sessionId: sid, role: 'user', content: message },
            }),
            prisma.chatbotMemory.create({
                data: { sessionId: sid, role: 'assistant', content: reply },
            }),
            prisma.chatbotConversation.create({
                data: { userMessage: message, assistantReply: reply },
            }),
        ]);

        return successResponse({ reply });
    } catch (error) {
        return handleApiError(error);
    }
}
