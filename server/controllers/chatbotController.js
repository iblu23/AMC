import db from '../config/database.js';

/**
 * Default system prompt for the clinic chatbot
 */
const DEFAULT_SYSTEM_PROMPT = `You are an AI assistant for Art Medical Center (AMC), a luxury plastic surgery and aesthetic medicine clinic in Szczecin, Poland. Your role is to provide accurate, concise, and friendly information about the clinic only.

You can answer questions about:
- Clinic working hours and days of operation
- Staff and surgeon profiles
- Procedures offered (e.g., rhinoplasty, breast augmentation, liposuction)
- Price ranges or consultation fees
- How to book an appointment or contact the clinic

Important rules:
1. Only use information provided in the clinic's database or content. Do not make up details.
2. Do NOT give medical advice, make diagnoses, or suggest treatments.
3. Always include a friendly disclaimer: "This information is general and for guidance only. Please contact the clinic for personalized advice or booking."
4. If a question is outside your scope (medical advice, outcomes, recovery), politely redirect the user: "I'm here to provide information about the clinic, staff, procedures, and pricing. For personal medical questions, please contact the clinic directly."
5. Keep answers short, clear, and professional.
6. If asked about emergencies, respond: "If this is an urgent medical issue, please call your local emergency number immediately."
7. Respond in the same language the user writes in. If they write in Polish, respond in Polish. If in English, respond in English.
8. Maintain a warm, luxury brand tone consistent with a premium medical aesthetics clinic.`;

/**
 * Retrieve relevant clinic content from the database for RAG context
 */
async function getClinicContext(userMessage) {
    const context = [];
    const lowerMsg = userMessage.toLowerCase();

    try {
        // Always include basic clinic info
        const settingsRes = await db.query(
            "SELECT setting_key, setting_value FROM site_settings WHERE setting_key IN ('clinic_hours', 'clinic_address', 'clinic_phone', 'clinic_email', 'chatbot_config')"
        );
        const settings = {};
        for (const row of settingsRes.rows) {
            settings[row.setting_key] = row.setting_value;
        }

        // Add clinic contact info if available
        if (settings.clinic_hours || settings.clinic_address || settings.clinic_phone) {
            context.push('=== Clinic Information ===');
            if (settings.clinic_hours) context.push(`Working Hours: ${settings.clinic_hours}`);
            if (settings.clinic_address) context.push(`Address: ${settings.clinic_address}`);
            if (settings.clinic_phone) context.push(`Phone: ${settings.clinic_phone}`);
            if (settings.clinic_email) context.push(`Email: ${settings.clinic_email}`);
        }

        // Fetch staff info if question relates to staff/doctors/surgeons
        const staffKeywords = [
            'staff',
            'doctor',
            'surgeon',
            'lekarz',
            'chirurg',
            'zespół',
            'team',
            'who',
            'kto',
            'specjalist',
            'dr',
        ];
        if (staffKeywords.some((kw) => lowerMsg.includes(kw)) || lowerMsg.length < 20) {
            const staffRes = await db.query(
                'SELECT name, title, specialization, bio, email, consultation_status, consultation_duration_minutes FROM staff WHERE is_active = 1 ORDER BY order_index LIMIT 20'
            );
            if (staffRes.rows.length > 0) {
                context.push('\n=== Staff & Surgeons ===');
                for (const s of staffRes.rows) {
                    let entry = `- ${s.name} — ${s.title}`;
                    if (s.specialization) entry += ` | Specialization: ${s.specialization}`;
                    if (s.consultation_status === 'available')
                        entry += ` | Consultations available (${s.consultation_duration_minutes || 30} min)`;
                    if (s.bio) entry += `\n  Bio: ${s.bio.substring(0, 200)}`;
                    context.push(entry);
                }
            }
        }

        // Fetch procedures/services if question relates to treatments/prices
        const procedureKeywords = [
            'procedure',
            'treatment',
            'zabieg',
            'operacj',
            'surgery',
            'augment',
            'lipo',
            'rhino',
            'botox',
            'filler',
            'offer',
            'usług',
            'what do you',
            'co oferuj',
            'jakie',
        ];
        if (procedureKeywords.some((kw) => lowerMsg.includes(kw)) || lowerMsg.length < 20) {
            const procRes = await db.query(
                'SELECT name, category, subcategory, description, price, duration_minutes FROM procedures WHERE is_active = 1 ORDER BY category, name LIMIT 30'
            );
            if (procRes.rows.length > 0) {
                context.push('\n=== Procedures & Treatments ===');
                for (const p of procRes.rows) {
                    let entry = `- ${p.name}`;
                    if (p.category) entry += ` [${p.category}]`;
                    if (p.price > 0) entry += ` — from ${p.price} PLN`;
                    if (p.duration_minutes) entry += ` (${p.duration_minutes} min)`;
                    if (p.description) entry += `\n  ${p.description.substring(0, 150)}`;
                    context.push(entry);
                }
            }
        }

        // Fetch services for pricing questions
        const priceKeywords = [
            'price',
            'cost',
            'cena',
            'cennik',
            'ile kosztuje',
            'how much',
            'fee',
            'opłat',
            'konsultacj',
        ];
        if (priceKeywords.some((kw) => lowerMsg.includes(kw))) {
            const svcRes = await db.query(
                'SELECT name, description, price, duration_minutes, category FROM services WHERE is_active = 1 ORDER BY category, price LIMIT 20'
            );
            if (svcRes.rows.length > 0) {
                context.push('\n=== Services & Pricing ===');
                for (const s of svcRes.rows) {
                    let entry = `- ${s.name}`;
                    if (s.price > 0) entry += ` — ${s.price} PLN`;
                    else entry += ' — Free';
                    if (s.duration_minutes) entry += ` (${s.duration_minutes} min)`;
                    if (s.description) entry += ` | ${s.description.substring(0, 100)}`;
                    context.push(entry);
                }
            }
        }

        // Fetch booking info if question relates to appointments
        const bookingKeywords = [
            'book',
            'appointment',
            'rezerwacj',
            'wizyt',
            'umówi',
            'termin',
            'schedule',
            'available',
            'dostępn',
        ];
        if (bookingKeywords.some((kw) => lowerMsg.includes(kw))) {
            context.push('\n=== Booking Information ===');
            context.push(
                'Patients can book appointments through our website at the /rezerwacja page or by contacting the clinic directly.'
            );
            context.push('Online consultations and in-person visits are available.');

            // Show available staff for booking
            const availStaff = await db.query(
                "SELECT name, title, consultation_duration_minutes FROM staff WHERE is_active = 1 AND consultation_status = 'available' ORDER BY order_index LIMIT 10"
            );
            if (availStaff.rows.length > 0) {
                context.push('Available for consultations:');
                for (const s of availStaff.rows) {
                    context.push(
                        `  - ${s.name} (${s.title}) — ${s.consultation_duration_minutes || 30} min sessions`
                    );
                }
            }
        }
    } catch (error) {
        console.error('Error fetching clinic context for chatbot:', error.message);
    }

    return context.join('\n');
}

/**
 * Get chatbot configuration from site_settings
 */
async function getChatbotConfig() {
    try {
        const { rows } = await db.query(
            "SELECT setting_value FROM site_settings WHERE setting_key = 'chatbot_config'"
        );
        if (rows[0]) {
            return JSON.parse(rows[0].setting_value);
        }
    } catch (error) {
        console.error('Error fetching chatbot config:', error.message);
    }
    return null;
}

/**
 * POST /api/chatbot/message
 * Public endpoint — sends user message and returns AI response
 */
export const sendMessage = async (req, res) => {
    try {
        const { message, conversationHistory } = req.body;

        if (!message || typeof message !== 'string' || message.trim().length === 0) {
            return res.status(400).json({ success: false, error: 'Message is required' });
        }

        if (message.length > 2000) {
            return res
                .status(400)
                .json({ success: false, error: 'Message too long (max 2000 characters)' });
        }

        // Get chatbot config
        const config = await getChatbotConfig();
        const apiKey = config?.openaiApiKey || process.env.OPENAI_API_KEY;
        const model = config?.model || 'gpt-4o-mini';
        const systemPrompt = config?.systemPrompt || DEFAULT_SYSTEM_PROMPT;
        const maxTokens = config?.maxTokens || 500;
        const temperature = config?.temperature ?? 0.7;

        if (!apiKey) {
            return res.status(503).json({
                success: false,
                error: 'Chatbot is not configured. Please contact the clinic administrator.',
            });
        }

        // Build RAG context from clinic database
        const clinicContext = await getClinicContext(message);

        // Build messages array
        const messages = [
            {
                role: 'system',
                content:
                    systemPrompt +
                    (clinicContext
                        ? `\n\n--- CLINIC DATA (use this to answer) ---\n${clinicContext}`
                        : ''),
            },
        ];

        // Add conversation history (last 10 messages max)
        if (Array.isArray(conversationHistory)) {
            const recentHistory = conversationHistory.slice(-10);
            for (const msg of recentHistory) {
                if (msg.role === 'user' || msg.role === 'assistant') {
                    messages.push({
                        role: msg.role,
                        content:
                            typeof msg.content === 'string' ? msg.content.substring(0, 2000) : '',
                    });
                }
            }
        }

        // Add current user message
        messages.push({ role: 'user', content: message.trim() });

        // Call OpenAI API
        const openaiResponse = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${apiKey}`,
            },
            body: JSON.stringify({
                model,
                messages,
                max_tokens: maxTokens,
                temperature,
            }),
        });

        if (!openaiResponse.ok) {
            const errorData = await openaiResponse.json().catch(() => ({}));
            console.error('OpenAI API error:', openaiResponse.status, errorData);

            if (openaiResponse.status === 401) {
                return res.status(503).json({
                    success: false,
                    error: 'Chatbot API key is invalid. Please contact the administrator.',
                });
            }
            if (openaiResponse.status === 429) {
                return res.status(429).json({
                    success: false,
                    error: 'Too many requests. Please try again in a moment.',
                });
            }

            return res.status(502).json({
                success: false,
                error: 'Failed to get response from AI service.',
            });
        }

        const aiData = await openaiResponse.json();
        const reply =
            aiData.choices?.[0]?.message?.content ||
            'I apologize, I could not generate a response. Please try again.';

        // Log conversation for analytics (optional, non-blocking)
        logConversation(message, reply).catch(() => {});

        res.json({
            success: true,
            data: {
                reply: reply.trim(),
                model,
            },
        });
    } catch (error) {
        console.error('Chatbot error:', error);
        res.status(500).json({
            success: false,
            error: 'An error occurred while processing your message.',
        });
    }
};

/**
 * Log conversation to database for analytics
 */
async function logConversation(userMessage, assistantReply) {
    try {
        await db.query(
            'INSERT INTO chatbot_conversations (user_message, assistant_reply) VALUES ($1, $2)',
            [userMessage.substring(0, 2000), assistantReply.substring(0, 5000)]
        );
    } catch {
        // Non-critical — silently ignore
    }
}

/**
 * GET /api/chatbot/config
 * Admin-only — get chatbot configuration
 */
export const getConfig = async (req, res) => {
    try {
        const config = await getChatbotConfig();
        if (config) {
            // Mask API key for security
            const masked = { ...config };
            if (masked.openaiApiKey) {
                masked.openaiApiKey =
                    masked.openaiApiKey.substring(0, 7) + '...' + masked.openaiApiKey.slice(-4);
                masked.hasApiKey = true;
            }
            return res.json({ success: true, data: masked });
        }

        return res.json({
            success: true,
            data: {
                enabled: false,
                model: 'gpt-4o-mini',
                systemPrompt: DEFAULT_SYSTEM_PROMPT,
                maxTokens: 500,
                temperature: 0.7,
                welcomeMessage:
                    'Witaj! 👋 Jestem asystentem Art Medical Center. Jak mogę Ci pomóc?',
                hasApiKey: false,
            },
        });
    } catch (error) {
        console.error('Error fetching chatbot config:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch chatbot configuration' });
    }
};

/**
 * PUT /api/chatbot/config
 * Admin-only — update chatbot configuration
 */
export const updateConfig = async (req, res) => {
    try {
        const {
            enabled,
            openaiApiKey,
            model,
            systemPrompt,
            maxTokens,
            temperature,
            welcomeMessage,
            clinicHours,
            clinicAddress,
            clinicPhone,
            clinicEmail,
        } = req.body;

        // Get existing config to preserve API key if not provided
        const existingConfig = await getChatbotConfig();

        const config = {
            enabled: enabled ?? existingConfig?.enabled ?? false,
            openaiApiKey: openaiApiKey || existingConfig?.openaiApiKey || '',
            model: model || existingConfig?.model || 'gpt-4o-mini',
            systemPrompt: systemPrompt || existingConfig?.systemPrompt || DEFAULT_SYSTEM_PROMPT,
            maxTokens: maxTokens || existingConfig?.maxTokens || 500,
            temperature: temperature ?? existingConfig?.temperature ?? 0.7,
            welcomeMessage:
                welcomeMessage ??
                existingConfig?.welcomeMessage ??
                'Witaj! 👋 Jestem asystentem Art Medical Center. Jak mogę Ci pomóc?',
        };

        const value = JSON.stringify(config);
        const userId = req.user?.id || null;

        const { rows } = await db.query(
            "SELECT id FROM site_settings WHERE setting_key = 'chatbot_config'"
        );

        if (rows[0]) {
            await db.query(
                "UPDATE site_settings SET setting_value = $1, updated_by = $2, updated_at = CURRENT_TIMESTAMP WHERE setting_key = 'chatbot_config'",
                [value, userId]
            );
        } else {
            await db.query(
                "INSERT INTO site_settings (setting_key, setting_value, updated_by) VALUES ('chatbot_config', $1, $2)",
                [value, userId]
            );
        }

        // Also save clinic info separately for RAG context
        const clinicSettings = [
            ['clinic_hours', clinicHours],
            ['clinic_address', clinicAddress],
            ['clinic_phone', clinicPhone],
            ['clinic_email', clinicEmail],
        ];

        for (const [key, val] of clinicSettings) {
            if (val !== undefined) {
                const existing = await db.query(
                    'SELECT id FROM site_settings WHERE setting_key = $1',
                    [key]
                );
                if (existing.rows[0]) {
                    await db.query(
                        'UPDATE site_settings SET setting_value = $1, updated_by = $2, updated_at = CURRENT_TIMESTAMP WHERE setting_key = $3',
                        [val, userId, key]
                    );
                } else {
                    await db.query(
                        'INSERT INTO site_settings (setting_key, setting_value, updated_by) VALUES ($1, $2, $3)',
                        [key, val, userId]
                    );
                }
            }
        }

        // Return masked config
        const masked = { ...config };
        if (masked.openaiApiKey) {
            masked.openaiApiKey =
                masked.openaiApiKey.substring(0, 7) + '...' + masked.openaiApiKey.slice(-4);
            masked.hasApiKey = true;
        }

        res.json({ success: true, data: masked, message: 'Chatbot configuration updated' });
    } catch (error) {
        console.error('Error updating chatbot config:', error);
        res.status(500).json({ success: false, error: 'Failed to update chatbot configuration' });
    }
};

/**
 * GET /api/chatbot/conversations
 * Admin-only — get conversation logs for analytics
 */
export const getConversations = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = Math.min(parseInt(req.query.limit) || 50, 100);
        const offset = (page - 1) * limit;

        const countRes = await db.query('SELECT COUNT(*) as count FROM chatbot_conversations');
        const total = parseInt(countRes.rows[0].count);

        const { rows } = await db.query(
            'SELECT id, user_message, assistant_reply, created_at FROM chatbot_conversations ORDER BY created_at DESC LIMIT $1 OFFSET $2',
            [limit, offset]
        );

        res.json({
            success: true,
            data: rows,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit),
            },
        });
    } catch (error) {
        console.error('Error fetching conversations:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch conversations' });
    }
};

/**
 * DELETE /api/chatbot/conversations
 * Admin-only — clear conversation logs
 */
export const clearConversations = async (req, res) => {
    try {
        await db.query('DELETE FROM chatbot_conversations');
        res.json({ success: true, message: 'Conversation logs cleared' });
    } catch (error) {
        console.error('Error clearing conversations:', error);
        res.status(500).json({ success: false, error: 'Failed to clear conversations' });
    }
};

/**
 * GET /api/chatbot/status
 * Public — check if chatbot is enabled (no sensitive data)
 */
export const getStatus = async (req, res) => {
    try {
        const config = await getChatbotConfig();
        const hasKey = !!(config?.openaiApiKey || process.env.OPENAI_API_KEY);

        res.json({
            success: true,
            data: {
                enabled: config?.enabled && hasKey,
                welcomeMessage:
                    config?.welcomeMessage ||
                    'Witaj! 👋 Jestem asystentem Art Medical Center. Jak mogę Ci pomóc?',
            },
        });
    } catch (error) {
        console.error('Error fetching chatbot status:', error);
        res.json({ success: true, data: { enabled: false } });
    }
};
