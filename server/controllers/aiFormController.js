import db from '../config/database.js';

/**
 * AI Form-Filling Controller
 * Uses Gemini to extract structured data from free-text bio/description
 * and fill admin forms automatically.
 */

const MAX_RETRIES = 2;
const TIMEOUT_MS = 30000;

// Form schemas define what fields to extract for each entity type
const FORM_SCHEMAS = {
    staff: {
        fields: {
            name: { type: 'string', description: 'Full name (first and last)' },
            title: {
                type: 'string',
                description: 'Professional title (e.g., dr n. med., lek. med.)',
            },
            specialization: { type: 'string', description: 'Medical specialization' },
            bio: { type: 'string', description: 'Professional biography (2-3 sentences)' },
            email: { type: 'string', description: 'Email address if mentioned' },
            phone: { type: 'string', description: 'Phone number if mentioned' },
        },
        example: {
            name: 'dr n. med. Artur Śliwiński',
            title: 'Specjalista chirurgii plastycznej',
            specialization: 'Chirurgia plastyczna, rekonstrukcyjna i estetyczna',
            bio: 'Doświadczony chirurg plastyczny z ponad 15-letnim doświadczeniem...',
            email: '',
            phone: '',
        },
    },
    procedure: {
        fields: {
            name: { type: 'string', description: 'Procedure name' },
            category: {
                type: 'string',
                description: 'Category (e.g., Chirurgia Plastyczna, Medycyna Estetyczna)',
            },
            subcategory: { type: 'string', description: 'Subcategory if applicable' },
            description: { type: 'string', description: 'Detailed description of the procedure' },
            requirements: { type: 'string', description: 'Pre-procedure requirements' },
            duration_minutes: { type: 'number', description: 'Estimated duration in minutes' },
            price: { type: 'number', description: 'Price in PLN if mentioned' },
            price_text: { type: 'string', description: 'Price text (e.g., "od 5000 zł")' },
        },
        example: {
            name: 'Plastyka powiek (Blepharoplastyka)',
            category: 'Chirurgia Plastyczna',
            subcategory: 'Twarz',
            description: 'Zabieg chirurgiczny mający na celu korektę opadających powiek...',
            requirements: 'Konsultacja wstępna, badania krwi',
            duration_minutes: 90,
            price: 5000,
            price_text: 'od 5 000 zł',
        },
    },
    news: {
        fields: {
            title: { type: 'string', description: 'Article title' },
            excerpt: { type: 'string', description: 'Short excerpt (1-2 sentences)' },
            content: { type: 'string', description: 'Full article content' },
        },
        example: {
            title: 'Nowe techniki w chirurgii plastycznej twarzy',
            excerpt: 'Poznaj najnowsze metody odmładzania twarzy stosowane w AMC.',
            content: 'Art Medical Center wprowadza innowacyjne techniki...',
        },
    },
    service: {
        fields: {
            name: { type: 'string', description: 'Service name' },
            description: { type: 'string', description: 'Service description' },
            category: { type: 'string', description: 'Service category' },
            duration_minutes: { type: 'number', description: 'Duration in minutes' },
            price: { type: 'number', description: 'Price in PLN' },
        },
        example: {
            name: 'Konsultacja chirurgiczna',
            description: 'Indywidualna konsultacja z chirurgiem plastycznym...',
            category: 'Konsultacje',
            duration_minutes: 30,
            price: 300,
        },
    },
};

/**
 * Get Gemini API key from DB config or env
 */
async function getGeminiApiKey() {
    try {
        const { rows } = await db.query(
            "SELECT setting_value FROM site_settings WHERE setting_key = 'chatbot_config'"
        );
        if (rows[0]) {
            const config = JSON.parse(rows[0].setting_value);
            if (config.geminiApiKey) return config.geminiApiKey.trim();
        }
    } catch (e) {
        console.warn('Could not read chatbot config for Gemini key:', e.message);
    }
    return (process.env.GEMINI_API_KEY || '').trim() || null;
}

/**
 * Call Gemini with retries and proper error handling
 */
async function callGeminiWithRetries(apiKey, prompt, retries = MAX_RETRIES) {
    const model = 'gemini-2.5-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

    const requestBody = {
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
            temperature: 0.1,
            maxOutputTokens: 2048,
            responseMimeType: 'application/json',
        },
    };

    for (let attempt = 0; attempt <= retries; attempt++) {
        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

            const response = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(requestBody),
                signal: controller.signal,
            });

            clearTimeout(timeoutId);

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                const errorMsg = errorData.error?.message || response.statusText;

                if (response.status === 429 && attempt < retries) {
                    const delay = Math.min(2000 * (attempt + 1), 6000);
                    console.warn(
                        `⚠️ Gemini rate limited, retrying in ${delay}ms (attempt ${attempt + 1}/${retries})`
                    );
                    await new Promise((r) => setTimeout(r, delay));
                    continue;
                }

                throw new Error(`Gemini API error (${response.status}): ${errorMsg}`);
            }

            const data = await response.json();
            const text = data.candidates?.[0]?.content?.parts?.[0]?.text;

            if (!text || !text.trim()) {
                if (attempt < retries) {
                    console.warn(
                        `⚠️ Gemini returned empty response, retrying (attempt ${attempt + 1}/${retries})`
                    );
                    await new Promise((r) => setTimeout(r, 1000));
                    continue;
                }
                throw new Error('Gemini returned empty response after all retries');
            }

            // Parse JSON (strip markdown fences if present)
            const cleanText = text
                .replace(/```json\s*/g, '')
                .replace(/```\s*/g, '')
                .trim();

            try {
                return JSON.parse(cleanText);
            } catch {
                if (attempt < retries) {
                    console.warn(
                        `⚠️ Failed to parse Gemini JSON, retrying (attempt ${attempt + 1}/${retries})`
                    );
                    continue;
                }
                console.error('Failed to parse Gemini response:', cleanText.substring(0, 500));
                throw new Error('Invalid JSON in Gemini response');
            }
        } catch (error) {
            if (error.name === 'AbortError') {
                if (attempt < retries) {
                    console.warn(
                        `⚠️ Gemini request timed out, retrying (attempt ${attempt + 1}/${retries})`
                    );
                    continue;
                }
                throw new Error('Gemini request timed out after all retries');
            }
            if (attempt >= retries) throw error;
        }
    }
}

/**
 * POST /api/ai/fill-form
 * Body: { formType: 'staff'|'procedure'|'news'|'service', text: "free text bio/description", lang?: 'pl'|'en'|'de' }
 * Returns: { success: true, data: { ...extracted fields } }
 */
export const fillForm = async (req, res) => {
    try {
        const { formType, text, lang = 'pl' } = req.body;

        if (!formType || !text) {
            return res.status(400).json({
                success: false,
                error: 'formType and text are required',
            });
        }

        if (!FORM_SCHEMAS[formType]) {
            return res.status(400).json({
                success: false,
                error: `Unknown form type: ${formType}. Supported: ${Object.keys(FORM_SCHEMAS).join(', ')}`,
            });
        }

        if (text.length > 10000) {
            return res.status(400).json({
                success: false,
                error: 'Text too long (max 10000 characters)',
            });
        }

        const apiKey = await getGeminiApiKey();
        if (!apiKey) {
            return res.status(503).json({
                success: false,
                error: 'Gemini API key not configured. Set it in Chatbot settings or as GEMINI_API_KEY env var.',
            });
        }

        const schema = FORM_SCHEMAS[formType];
        const fieldDescriptions = Object.entries(schema.fields)
            .map(([key, info]) => `  "${key}": ${info.type} — ${info.description}`)
            .join('\n');

        const langName = { pl: 'Polish', en: 'English', de: 'German' }[lang] || 'Polish';

        const prompt = `You are a data extraction assistant for a luxury medical clinic (Art Medical Center, Szczecin, Poland).

Extract structured data from the following text and return it as a JSON object.
The output language should be ${langName}.

FORM TYPE: ${formType}
EXPECTED FIELDS:
${fieldDescriptions}

EXAMPLE OUTPUT:
${JSON.stringify(schema.example, null, 2)}

RULES:
1. Return ONLY a valid JSON object with the exact field names listed above.
2. If a field value cannot be determined from the text, use an empty string "" for strings or 0 for numbers.
3. Do NOT invent information not present in the text.
4. Keep medical terminology accurate.
5. For bio/description fields, write in a professional, premium medical clinic tone.
6. Do NOT wrap the JSON in markdown code fences.

TEXT TO EXTRACT FROM:
${text}`;

        const result = await callGeminiWithRetries(apiKey, prompt);

        // Validate result has expected fields
        const validated = {};
        for (const [key, info] of Object.entries(schema.fields)) {
            if (key in result) {
                if (info.type === 'number') {
                    validated[key] =
                        typeof result[key] === 'number'
                            ? result[key]
                            : parseFloat(result[key]) || 0;
                } else {
                    validated[key] =
                        typeof result[key] === 'string' ? result[key] : String(result[key] || '');
                }
            } else {
                validated[key] = info.type === 'number' ? 0 : '';
            }
        }

        res.json({ success: true, data: validated });
    } catch (error) {
        console.error('AI form fill error:', error.message);
        res.status(502).json({
            success: false,
            error: error.message || 'Failed to fill form with AI',
        });
    }
};

/**
 * GET /api/ai/form-schemas
 * Returns available form schemas for the frontend
 */
export const getFormSchemas = async (_req, res) => {
    const schemas = {};
    for (const [key, schema] of Object.entries(FORM_SCHEMAS)) {
        schemas[key] = {
            fields: Object.entries(schema.fields).map(([name, info]) => ({
                name,
                type: info.type,
                description: info.description,
            })),
        };
    }
    res.json({ success: true, data: schemas });
};

/**
 * POST /api/ai/fill-form-multilingual
 * Fills form in all 3 languages at once
 * Body: { formType, text, sourceLang?: 'pl' }
 * Returns: { success: true, data: { pl: {...}, en: {...}, de: {...} } }
 */
export const fillFormMultilingual = async (req, res) => {
    try {
        const { formType, text, sourceLang = 'pl' } = req.body;

        if (!formType || !text) {
            return res.status(400).json({
                success: false,
                error: 'formType and text are required',
            });
        }

        if (!FORM_SCHEMAS[formType]) {
            return res.status(400).json({
                success: false,
                error: `Unknown form type: ${formType}`,
            });
        }

        const apiKey = await getGeminiApiKey();
        if (!apiKey) {
            return res.status(503).json({
                success: false,
                error: 'Gemini API key not configured.',
            });
        }

        const schema = FORM_SCHEMAS[formType];
        const fieldDescriptions = Object.entries(schema.fields)
            .map(([key, info]) => `  "${key}": ${info.type} — ${info.description}`)
            .join('\n');

        const sourceLangName =
            { pl: 'Polish', en: 'English', de: 'German' }[sourceLang] || 'Polish';

        const prompt = `You are a data extraction and translation assistant for a luxury medical clinic (Art Medical Center, Szczecin, Poland).

Extract structured data from the following text and return it as a JSON object with THREE language versions: "pl" (Polish), "en" (English), "de" (German).

The source text is in ${sourceLangName}. Extract the data first, then translate to the other two languages.

FORM TYPE: ${formType}
EXPECTED FIELDS PER LANGUAGE:
${fieldDescriptions}

EXPECTED OUTPUT FORMAT:
{
  "pl": { ${Object.keys(schema.fields)
      .map((k) => `"${k}": "..."`)
      .join(', ')} },
  "en": { ${Object.keys(schema.fields)
      .map((k) => `"${k}": "..."`)
      .join(', ')} },
  "de": { ${Object.keys(schema.fields)
      .map((k) => `"${k}": "..."`)
      .join(', ')} }
}

RULES:
1. Return ONLY a valid JSON object with "pl", "en", "de" keys.
2. Each language key contains the same fields with translated values.
3. Keep medical terminology accurate in all languages.
4. Professional, premium medical clinic tone.
5. If a field cannot be determined, use "" for strings or 0 for numbers.
6. Do NOT invent information not in the source text.
7. Names and email/phone should remain the same across languages.

TEXT TO EXTRACT FROM:
${text}`;

        const result = await callGeminiWithRetries(apiKey, prompt);

        // Validate all 3 language versions
        const validated = {};
        for (const lang of ['pl', 'en', 'de']) {
            validated[lang] = {};
            const langData = result[lang] || {};
            for (const [key, info] of Object.entries(schema.fields)) {
                if (key in langData) {
                    if (info.type === 'number') {
                        validated[lang][key] =
                            typeof langData[key] === 'number'
                                ? langData[key]
                                : parseFloat(langData[key]) || 0;
                    } else {
                        validated[lang][key] =
                            typeof langData[key] === 'string'
                                ? langData[key]
                                : String(langData[key] || '');
                    }
                } else {
                    validated[lang][key] = info.type === 'number' ? 0 : '';
                }
            }
        }

        res.json({ success: true, data: validated });
    } catch (error) {
        console.error('AI multilingual form fill error:', error.message);
        res.status(502).json({
            success: false,
            error: error.message || 'Failed to fill form with AI',
        });
    }
};
