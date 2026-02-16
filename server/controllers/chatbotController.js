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
            const config = JSON.parse(rows[0].setting_value);
            // Default to OpenAI for backward compatibility
            if (!config.provider) {
                config.provider = 'openai';
            }
            return config;
        }
    } catch (error) {
        console.error('Error fetching chatbot config:', error.message);
    }
    return null;
}

/**
 * Load conversation memory from DB for Gemini persistent sessions
 * Returns the last N messages for the given session
 */
async function loadGeminiMemory(sessionId, limit = 20) {
    try {
        const { rows } = await db.query(
            'SELECT role, content FROM chatbot_memory WHERE session_id = $1 ORDER BY created_at DESC LIMIT $2',
            [sessionId, limit]
        );
        return rows.reverse();
    } catch (error) {
        console.error('Error loading Gemini memory:', error.message);
        return [];
    }
}

/**
 * Save a message to Gemini conversation memory in DB
 */
async function saveGeminiMemory(sessionId, role, content) {
    try {
        await db.query(
            'INSERT INTO chatbot_memory (session_id, role, content) VALUES ($1, $2, $3)',
            [sessionId, role, content.substring(0, 5000)]
        );
    } catch (error) {
        console.error('Error saving Gemini memory:', error.message);
    }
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
        const provider = config?.provider || 'openai';
        const systemPrompt = config?.systemPrompt || DEFAULT_SYSTEM_PROMPT;
        const maxTokens = config?.maxTokens || 500;
        const temperature = config?.temperature ?? 0.7;

        // Get API key based on provider
        let apiKey;
        let model;
        if (provider === 'gemini') {
            apiKey = (config?.geminiApiKey || process.env.GEMINI_API_KEY || '').trim();
            model = config?.model || 'gemini-2.5-flash';
        } else if (provider === 'huggingface') {
            apiKey = (config?.huggingfaceApiKey || process.env.HUGGINGFACE_API_KEY || '').trim();
            model = config?.model || 'mistralai/Mistral-7B-Instruct-v0.3';
        } else {
            apiKey = (config?.openaiApiKey || process.env.OPENAI_API_KEY || '').trim();
            model = config?.model || 'gpt-4o-mini';
        }

        if (!apiKey) {
            console.error(`❌ Chatbot: No API key configured for provider=${provider}`);
            return res.status(503).json({
                success: false,
                error: `Chatbot is not configured. The ${provider === 'openai' ? 'OpenAI' : provider === 'gemini' ? 'Gemini' : 'Hugging Face'} API key is missing. Please contact the clinic administrator to configure the chatbot in the admin dashboard.`,
            });
        }

        // Debug logging for API key source and format
        const keySource = config?.openaiApiKey ? 'database' : 'environment';
        console.log(
            `🔑 Using ${provider} API key from ${keySource}: length=${apiKey.length}, prefix=${apiKey.substring(0, 10)}...`
        );

        // Validate API key format
        if (provider === 'openai' && !apiKey.startsWith('sk-')) {
            console.error("❌ Invalid OpenAI API key format: does not start with 'sk-'");
            return res.status(503).json({
                success: false,
                error: 'Invalid OpenAI API key format. The key should start with "sk-". Please check your configuration.',
            });
        }

        // Build RAG context from clinic database
        const clinicContext = await getClinicContext(message);

        // Build messages array
        let messages = [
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
        // Note: frontend sends conversationHistory that already includes the current user message,
        // so we exclude the last entry to avoid duplication (we add it explicitly below).
        if (Array.isArray(conversationHistory) && conversationHistory.length > 0) {
            const historyWithoutCurrent = conversationHistory.slice(0, -1).slice(-10);
            for (const msg of historyWithoutCurrent) {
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

        // For Gemini with DB memory, load persistent history and merge
        const sessionId = req.body.sessionId || 'default';
        if (provider === 'gemini' && config?.geminiMemoryEnabled) {
            const dbMemory = await loadGeminiMemory(sessionId);
            // Merge DB memory before the conversation history (after system prompt)
            if (dbMemory.length > 0) {
                const systemMsg = messages.shift();
                const memoryMsgs = dbMemory.map((m) => ({ role: m.role, content: m.content }));
                messages = [systemMsg, ...memoryMsgs, ...messages.slice(0, -1)];
                // Re-add the current user message at the end
                messages.push({ role: 'user', content: message.trim() });
            }
        }

        // Call AI API based on provider
        console.log(
            `🤖 Chatbot request: provider=${provider}, model=${model}, keyLength=${apiKey?.length || 0}, keyPrefix=${apiKey?.substring(0, 6) || 'none'}, messagesCount=${messages.length}`
        );

        let reply;
        try {
            if (provider === 'gemini') {
                reply = await callGeminiAPI(apiKey, model, messages, maxTokens, temperature);
            } else if (provider === 'huggingface') {
                reply = await callHuggingFaceAPI(apiKey, model, messages, maxTokens, temperature);
            } else {
                reply = await callOpenAIAPI(apiKey, model, messages, maxTokens, temperature);
            }
        } catch (apiError) {
            // API call threw an error with a specific message
            console.error(`❌ Chatbot: ${provider} API error:`, apiError.message);
            return res.status(502).json({
                success: false,
                error: apiError.message || 'Failed to get response from AI service.',
            });
        }

        if (!reply) {
            console.error(
                `❌ Chatbot: ${provider} returned no reply (value: ${JSON.stringify(reply)})`
            );
            // Return a more specific error message if available from the last API call
            let errorMessage = 'Failed to get response from AI service.';
            if (provider === 'huggingface') {
                errorMessage +=
                    ' Hugging Face models may need time to load (30-60s). Please verify your API token and try again.';
            } else if (provider === 'gemini') {
                errorMessage += ' Please verify your Gemini API key is valid.';
            } else {
                errorMessage += ' Please verify your OpenAI API key is valid.';
            }
            return res.status(502).json({
                success: false,
                error: errorMessage,
            });
        }

        // Log conversation for analytics (optional, non-blocking)
        logConversation(message, reply).catch(() => {});

        // Save to Gemini DB memory if enabled
        if (provider === 'gemini' && config?.geminiMemoryEnabled) {
            saveGeminiMemory(sessionId, 'user', message.trim()).catch(() => {});
            saveGeminiMemory(sessionId, 'assistant', reply.trim()).catch(() => {});
        }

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
 * Timeout wrapper for fetch requests
 */
async function fetchWithTimeout(url, options, timeoutMs = 25000) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
        const response = await fetch(url, {
            ...options,
            signal: controller.signal,
        });
        clearTimeout(timeoutId);
        return response;
    } catch (error) {
        clearTimeout(timeoutId);
        if (error.name === 'AbortError') {
            throw new Error('Request timeout - AI service took too long to respond');
        }
        throw error;
    }
}

/**
 * Call OpenAI API
 */
async function callOpenAIAPI(apiKey, model, messages, maxTokens, temperature) {
    try {
        const openaiResponse = await fetchWithTimeout(
            'https://api.openai.com/v1/chat/completions',
            {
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
            }
        );

        if (!openaiResponse.ok) {
            const errorData = await openaiResponse.json().catch(() => ({}));
            console.error('❌ OpenAI API error:', {
                status: openaiResponse.status,
                statusText: openaiResponse.statusText,
                error: errorData,
            });

            // Return detailed error message based on status code
            let errorMsg = `OpenAI API error (${openaiResponse.status})`;
            if (openaiResponse.status === 401) {
                errorMsg = 'Invalid OpenAI API key. Please check your API key configuration.';
            } else if (openaiResponse.status === 429) {
                errorMsg = 'OpenAI rate limit exceeded. Please try again in a moment.';
            } else if (openaiResponse.status === 400) {
                errorMsg = errorData.error?.message || 'Invalid request to OpenAI API.';
            } else if (openaiResponse.status === 500 || openaiResponse.status === 503) {
                errorMsg = 'OpenAI service is temporarily unavailable. Please try again later.';
            } else if (errorData.error?.message) {
                errorMsg = `OpenAI error: ${errorData.error.message}`;
            }

            throw new Error(errorMsg);
        }

        const aiData = await openaiResponse.json();
        const reply = aiData.choices?.[0]?.message?.content?.trim();

        if (!reply) {
            console.error(
                '❌ OpenAI returned empty response:',
                JSON.stringify(aiData).substring(0, 500)
            );
            throw new Error('OpenAI returned an empty response. Please try again.');
        }

        return reply;
    } catch (error) {
        console.error('OpenAI API call failed:', error.message);
        // Re-throw with the error message so it can be shown to the user
        throw error;
    }
}

/**
 * Call Google Gemini API
 */
async function callGeminiAPI(apiKey, model, messages, maxTokens, temperature) {
    try {
        // Convert messages to Gemini format
        let geminiContents = [];
        let systemInstruction = '';

        for (const msg of messages) {
            if (msg.role === 'system') {
                systemInstruction = msg.content;
            } else if (msg.role === 'user') {
                geminiContents.push({
                    role: 'user',
                    parts: [{ text: msg.content }],
                });
            } else if (msg.role === 'assistant') {
                geminiContents.push({
                    role: 'model',
                    parts: [{ text: msg.content }],
                });
            }
        }

        // Gemini requires the first content to have role 'user'.
        // Strip any leading 'model' messages (e.g. welcome message from history).
        while (geminiContents.length > 0 && geminiContents[0].role === 'model') {
            geminiContents.shift();
        }

        // Gemini also requires alternating user/model turns — deduplicate consecutive same-role entries
        if (geminiContents.length > 1) {
            const deduped = [geminiContents[0]];
            for (let i = 1; i < geminiContents.length; i++) {
                if (geminiContents[i].role === deduped[deduped.length - 1].role) {
                    // Merge text into previous entry of same role
                    deduped[deduped.length - 1].parts[0].text +=
                        '\n' + geminiContents[i].parts[0].text;
                } else {
                    deduped.push(geminiContents[i]);
                }
            }
            geminiContents = deduped;
        }

        if (geminiContents.length === 0) {
            console.error('❌ Gemini: no user messages to send after filtering');
            return null;
        }

        console.log(
            `🔍 Gemini: sending ${geminiContents.length} content blocks, first role=${geminiContents[0].role}, last role=${geminiContents[geminiContents.length - 1].role}`
        );

        const requestBody = {
            contents: geminiContents,
            generationConfig: {
                temperature: temperature,
                maxOutputTokens: maxTokens,
            },
        };

        // Add system instruction if available (supported in Gemini 1.5+)
        if (systemInstruction) {
            requestBody.systemInstruction = {
                parts: [{ text: systemInstruction }],
            };
        }

        const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
        console.log(`🔍 Gemini: calling ${geminiUrl} (key: ${apiKey?.substring(0, 10)}...)`);

        const geminiResponse = await fetchWithTimeout(`${geminiUrl}?key=${apiKey}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(requestBody),
        });

        if (!geminiResponse.ok) {
            const errorData = await geminiResponse.json().catch(() => ({}));
            console.error('❌ Gemini API error:', {
                status: geminiResponse.status,
                statusText: geminiResponse.statusText,
                error: JSON.stringify(errorData),
            });

            // Return user-friendly error message based on status code
            let errorMsg = `Gemini API error (${geminiResponse.status})`;
            if (geminiResponse.status === 400) {
                errorMsg =
                    errorData.error?.message ||
                    'Invalid request to Gemini API. This may be due to message format issues.';
            } else if (geminiResponse.status === 401 || geminiResponse.status === 403) {
                errorMsg = 'Invalid Gemini API key. Please check your API key configuration.';
            } else if (geminiResponse.status === 404) {
                errorMsg = `Gemini model "${model}" not found. Please verify your API key has access to this model, or select a different model.`;
            } else if (geminiResponse.status === 429) {
                errorMsg =
                    'Gemini API rate limit exceeded. Please wait a moment before trying again.';
            } else if (geminiResponse.status === 500 || geminiResponse.status === 503) {
                errorMsg = 'Gemini service is temporarily unavailable. Please try again later.';
            } else if (errorData.error?.message) {
                errorMsg = `Gemini error: ${errorData.error.message}`;
            }

            throw new Error(errorMsg);
        }

        const aiData = await geminiResponse.json();
        const reply = aiData.candidates?.[0]?.content?.parts?.[0]?.text?.trim();

        if (!reply) {
            console.error(
                '❌ Gemini returned empty response:',
                JSON.stringify(aiData).substring(0, 500)
            );
            throw new Error('Gemini returned an empty response. Please try again.');
        }

        return reply;
    } catch (error) {
        console.error('Gemini API call failed:', error.message);
        throw error;
    }
}

/**
 * Call Hugging Face Inference API
 */
async function callHuggingFaceAPI(apiKey, model, messages, maxTokens, temperature) {
    try {
        // Build prompt from messages for instruction-tuned models (fallback format)
        let prompt = '';
        for (const msg of messages) {
            if (msg.role === 'system') {
                prompt += `<s>[INST] <<SYS>>\n${msg.content}\n<</SYS>>\n\n`;
            } else if (msg.role === 'user') {
                prompt += `${msg.content} [/INST]`;
            } else if (msg.role === 'assistant') {
                prompt += `${msg.content}</s><s>[INST] `;
            }
        }

        // Try the Messages API first (OpenAI-compatible, supported by many HF models)
        console.log(`🔍 HuggingFace: trying Messages API for model=${model}`);
        try {
            const hfResponse = await fetchWithTimeout(
                `https://api-inference.huggingface.co/models/${model}/v1/chat/completions`,
                {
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
                }
            );

            if (hfResponse.ok) {
                const data = await hfResponse.json();
                const reply = data.choices?.[0]?.message?.content?.trim();
                if (reply) {
                    console.log('✅ HuggingFace Messages API succeeded');
                    return reply;
                }
                console.warn(
                    '⚠️ HF Messages API returned ok but no content:',
                    JSON.stringify(data).substring(0, 300)
                );
            } else {
                const errBody = await hfResponse.text().catch(() => '');
                console.warn(
                    `⚠️ HF Messages API returned ${hfResponse.status}: ${errBody.substring(0, 300)}`
                );
            }
        } catch (msgApiErr) {
            console.warn('⚠️ HF Messages API request failed:', msgApiErr.message);
        }

        // Fallback: use text-generation endpoint
        console.log('🔄 HF: falling back to text-generation endpoint');
        const fallbackResponse = await fetchWithTimeout(
            `https://api-inference.huggingface.co/models/${model}`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${apiKey}`,
                },
                body: JSON.stringify({
                    inputs: prompt,
                    parameters: {
                        max_new_tokens: maxTokens,
                        temperature,
                        return_full_text: false,
                    },
                }),
            }
        );

        if (!fallbackResponse.ok) {
            const errorData = await fallbackResponse.json().catch(() => ({}));
            console.error('❌ Hugging Face text-generation API error:', {
                status: fallbackResponse.status,
                statusText: fallbackResponse.statusText,
                error: JSON.stringify(errorData),
            });

            // Return user-friendly error message based on status code
            let errorMsg = `Hugging Face API error (${fallbackResponse.status})`;
            if (fallbackResponse.status === 401 || fallbackResponse.status === 403) {
                errorMsg =
                    'Invalid or missing Hugging Face API token. Please check your API key configuration.';
            } else if (fallbackResponse.status === 410) {
                errorMsg = `Model "${model}" has been removed or deprecated on Hugging Face. Please select a different model.`;
            } else if (fallbackResponse.status === 503) {
                errorMsg =
                    'Model is loading. Hugging Face models can take 30-60 seconds to wake up. Please try again in a moment.';
            } else if (fallbackResponse.status === 429) {
                errorMsg =
                    'Hugging Face rate limit exceeded. Please wait a moment before trying again.';
            } else if (fallbackResponse.status === 500) {
                errorMsg = 'Hugging Face service error. Please try again later.';
            } else if (errorData.error) {
                errorMsg = `Hugging Face error: ${errorData.error}`;
            }

            throw new Error(errorMsg);
        }

        const fallbackData = await fallbackResponse.json();
        const reply = fallbackData?.[0]?.generated_text?.trim();

        if (!reply) {
            console.error(
                '❌ HF returned empty response:',
                JSON.stringify(fallbackData).substring(0, 500)
            );
            throw new Error('Hugging Face returned an empty response. Please try again.');
        }

        return reply;
    } catch (error) {
        console.error('Hugging Face API call failed:', error.message);
        throw error;
    }
}

/**
 * Log conversation to database for analytics
 */
async function logConversation(userMessage, assistantReply) {
    try {
        await db.query(
            'INSERT INTO chatbot_conversations (user_message, assistant_reply) VALUES ($1, $2)',
            [userMessage.substring(0, 2000), assistantReply.substring(0, 5000)]
        );
        console.log('✅ Chatbot conversation logged to database');
    } catch (error) {
        console.error('❌ Failed to log chatbot conversation:', error.message);
        console.error('   Table: chatbot_conversations');
        console.error('   Error details:', error);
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
            // Mask API keys for security
            const masked = { ...config };
            if (masked.openaiApiKey) {
                masked.openaiApiKey =
                    masked.openaiApiKey.substring(0, 7) + '...' + masked.openaiApiKey.slice(-4);
                masked.hasOpenAIKey = true;
            }
            if (masked.geminiApiKey) {
                masked.geminiApiKey =
                    masked.geminiApiKey.substring(0, 7) + '...' + masked.geminiApiKey.slice(-4);
                masked.hasGeminiKey = true;
            }
            if (masked.huggingfaceApiKey) {
                masked.huggingfaceApiKey =
                    masked.huggingfaceApiKey.substring(0, 7) +
                    '...' +
                    masked.huggingfaceApiKey.slice(-4);
                masked.hasHuggingFaceKey = true;
            }
            return res.json({ success: true, data: masked });
        }

        return res.json({
            success: true,
            data: {
                enabled: false,
                provider: 'openai',
                model: 'gpt-4o-mini',
                systemPrompt: DEFAULT_SYSTEM_PROMPT,
                maxTokens: 500,
                temperature: 0.7,
                welcomeMessage:
                    'Witaj! 👋 Jestem asystentem Art Medical Center. Jak mogę Ci pomóc?',
                hasOpenAIKey: false,
                hasGeminiKey: false,
                hasHuggingFaceKey: false,
                geminiMemoryEnabled: false,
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
        console.log('🔄 Chatbot config update request from user:', req.user?.id || 'unknown');
        console.log('📝 Request body keys:', Object.keys(req.body));
        console.log('🔑 API keys in request:', {
            hasOpenAI: !!req.body.openaiApiKey,
            hasGemini: !!req.body.geminiApiKey,
            hasHF: !!req.body.huggingfaceApiKey,
        });

        const {
            enabled,
            provider,
            openaiApiKey,
            geminiApiKey,
            huggingfaceApiKey,
            model,
            systemPrompt,
            maxTokens,
            temperature,
            welcomeMessage,
            geminiMemoryEnabled,
            clinicHours,
            clinicAddress,
            clinicPhone,
            clinicEmail,
        } = req.body;

        // Get existing config to preserve API keys if not provided
        const existingConfig = await getChatbotConfig();
        console.log('📂 Existing config loaded:', {
            hasExisting: !!existingConfig,
            provider: existingConfig?.provider,
            hasOpenAIKey: !!existingConfig?.openaiApiKey,
            hasGeminiKey: !!existingConfig?.geminiApiKey,
            hasHFKey: !!existingConfig?.huggingfaceApiKey,
        });

        const config = {
            enabled: enabled ?? existingConfig?.enabled ?? false,
            provider: provider || existingConfig?.provider || 'openai',
            openaiApiKey: openaiApiKey || existingConfig?.openaiApiKey || '',
            geminiApiKey: geminiApiKey || existingConfig?.geminiApiKey || '',
            huggingfaceApiKey: huggingfaceApiKey || existingConfig?.huggingfaceApiKey || '',
            model: model || existingConfig?.model || 'gpt-4o-mini',
            systemPrompt: systemPrompt || existingConfig?.systemPrompt || DEFAULT_SYSTEM_PROMPT,
            maxTokens: maxTokens || existingConfig?.maxTokens || 500,
            temperature: temperature ?? existingConfig?.temperature ?? 0.7,
            welcomeMessage:
                welcomeMessage ??
                existingConfig?.welcomeMessage ??
                'Witaj! 👋 Jestem asystentem Art Medical Center. Jak mogę Ci pomóc?',
            geminiMemoryEnabled:
                geminiMemoryEnabled ?? existingConfig?.geminiMemoryEnabled ?? false,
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
            console.log('✅ Chatbot config UPDATED in database');
        } else {
            await db.query(
                "INSERT INTO site_settings (setting_key, setting_value, updated_by) VALUES ('chatbot_config', $1, $2)",
                [value, userId]
            );
            console.log('✅ Chatbot config INSERTED into database');
        }

        console.log('💾 Final config saved:', {
            provider: config.provider,
            model: config.model,
            hasOpenAIKey: !!config.openaiApiKey,
            openAIKeyLength: config.openaiApiKey?.length || 0,
            hasGeminiKey: !!config.geminiApiKey,
            geminiKeyLength: config.geminiApiKey?.length || 0,
            hasHFKey: !!config.huggingfaceApiKey,
            hfKeyLength: config.huggingfaceApiKey?.length || 0,
        });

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
            masked.hasOpenAIKey = true;
        }
        if (masked.geminiApiKey) {
            masked.geminiApiKey =
                masked.geminiApiKey.substring(0, 7) + '...' + masked.geminiApiKey.slice(-4);
            masked.hasGeminiKey = true;
        }
        if (masked.huggingfaceApiKey) {
            masked.huggingfaceApiKey =
                masked.huggingfaceApiKey.substring(0, 7) +
                '...' +
                masked.huggingfaceApiKey.slice(-4);
            masked.hasHuggingFaceKey = true;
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
        const provider = config?.provider || 'openai';
        let hasKey = false;

        if (provider === 'gemini') {
            hasKey = !!(config?.geminiApiKey || process.env.GEMINI_API_KEY);
        } else if (provider === 'huggingface') {
            hasKey = !!(config?.huggingfaceApiKey || process.env.HUGGINGFACE_API_KEY);
        } else {
            hasKey = !!(config?.openaiApiKey || process.env.OPENAI_API_KEY);
        }

        res.json({
            success: true,
            data: {
                enabled: config?.enabled && hasKey,
                provider,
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

/**
 * DELETE /api/chatbot/memory
 * Admin-only — clear Gemini conversation memory
 */
export const clearMemory = async (req, res) => {
    try {
        const sessionId = req.query.sessionId;
        if (sessionId) {
            await db.query('DELETE FROM chatbot_memory WHERE session_id = $1', [sessionId]);
        } else {
            await db.query('DELETE FROM chatbot_memory');
        }
        res.json({ success: true, message: 'Conversation memory cleared' });
    } catch (error) {
        console.error('Error clearing memory:', error);
        res.status(500).json({ success: false, error: 'Failed to clear conversation memory' });
    }
};
