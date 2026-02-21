import db from '../config/database.js';

const SUPPORTED_LANGS = ['pl', 'en', 'de'];
const LANG_NAMES = { pl: 'Polish', en: 'English', de: 'German' };

// Translatable fields per entity type
const TRANSLATABLE_FIELDS = {
    staff: ['name', 'title', 'specialization', 'bio'],
    procedures: ['name', 'description', 'requirements', 'category', 'subcategory', 'price_text'],
    news: ['title', 'excerpt', 'content'],
    services: ['name', 'description', 'category'],
    procedure_steps: ['title', 'instructions'],
    gallery_sections: ['title', 'description'],
};

/**
 * Get translations for an entity
 * GET /api/translations/:entityType/:entityId
 */
export const getTranslations = async (req, res) => {
    try {
        const { entityType, entityId } = req.params;
        const { lang } = req.query;

        let query = 'SELECT * FROM content_translations WHERE entity_type = $1 AND entity_id = $2';
        const params = [entityType, entityId];

        if (lang && SUPPORTED_LANGS.includes(lang)) {
            query += ' AND lang = $3';
            params.push(lang);
        }

        query += ' ORDER BY lang, field_name';

        const { rows } = await db.query(query, params);

        // Group by language
        const grouped = {};
        for (const row of rows) {
            if (!grouped[row.lang]) grouped[row.lang] = {};
            grouped[row.lang][row.field_name] = {
                value: row.value,
                auto_translated: !!row.auto_translated,
            };
        }

        res.json({ success: true, data: grouped });
    } catch (error) {
        console.error('Error fetching translations:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch translations' });
    }
};

/**
 * Get translations for multiple entities at once (batch)
 * POST /api/translations/batch
 * Body: { entities: [{ entity_type, entity_id }], lang: 'en' }
 */
export const getBatchTranslations = async (req, res) => {
    try {
        const { entities, lang } = req.body;

        if (!entities || !Array.isArray(entities) || entities.length === 0) {
            return res.status(400).json({ success: false, error: 'entities array is required' });
        }

        if (!lang || !SUPPORTED_LANGS.includes(lang)) {
            return res
                .status(400)
                .json({ success: false, error: 'Valid lang is required (pl, en, de)' });
        }

        // Build a query that fetches all at once
        const conditions = entities.map(
            (e, i) => `(entity_type = $${i * 2 + 1} AND entity_id = $${i * 2 + 2})`
        );
        const params = entities.flatMap((e) => [e.entity_type, e.entity_id]);
        const langParamIdx = params.length + 1;
        params.push(lang);

        const { rows } = await db.query(
            `SELECT * FROM content_translations 
             WHERE (${conditions.join(' OR ')}) AND lang = $${langParamIdx}`,
            params
        );

        // Group by entity_type:entity_id
        const result = {};
        for (const row of rows) {
            const key = `${row.entity_type}:${row.entity_id}`;
            if (!result[key]) result[key] = {};
            result[key][row.field_name] = row.value;
        }

        res.json({ success: true, data: result });
    } catch (error) {
        console.error('Error fetching batch translations:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch batch translations' });
    }
};

/**
 * Save translations for an entity (upsert)
 * PUT /api/translations/:entityType/:entityId
 * Body: { translations: { en: { name: "...", bio: "..." }, de: { name: "...", bio: "..." } } }
 */
export const saveTranslations = async (req, res) => {
    try {
        const { entityType, entityId } = req.params;
        const { translations } = req.body;

        if (!translations || typeof translations !== 'object') {
            return res
                .status(400)
                .json({ success: false, error: 'translations object is required' });
        }

        const allowedFields = TRANSLATABLE_FIELDS[entityType];
        if (!allowedFields) {
            return res
                .status(400)
                .json({ success: false, error: `Unknown entity type: ${entityType}` });
        }

        let savedCount = 0;

        for (const [lang, fields] of Object.entries(translations)) {
            if (!SUPPORTED_LANGS.includes(lang)) continue;
            if (!fields || typeof fields !== 'object') continue;

            for (const [fieldName, value] of Object.entries(fields)) {
                if (!allowedFields.includes(fieldName)) continue;
                if (value === null || value === undefined || value === '') {
                    // Delete empty translations
                    await db.query(
                        `DELETE FROM content_translations 
                         WHERE entity_type = $1 AND entity_id = $2 AND field_name = $3 AND lang = $4`,
                        [entityType, entityId, fieldName, lang]
                    );
                    continue;
                }

                await db.query(
                    `INSERT INTO content_translations (entity_type, entity_id, field_name, lang, value, auto_translated, updated_at)
                     VALUES ($1, $2, $3, $4, $5, 0, CURRENT_TIMESTAMP)
                     ON CONFLICT (entity_type, entity_id, field_name, lang)
                     DO UPDATE SET value = $5, auto_translated = 0, updated_at = CURRENT_TIMESTAMP`,
                    [entityType, entityId, fieldName, lang, String(value)]
                );
                savedCount++;
            }
        }

        res.json({ success: true, message: `Saved ${savedCount} translations` });
    } catch (error) {
        console.error('Error saving translations:', error);
        res.status(500).json({ success: false, error: 'Failed to save translations' });
    }
};

/**
 * Auto-translate content using Gemini
 * POST /api/translations/auto-translate
 * Body: { entityType, entityId, sourceLang, fields: { name: "...", bio: "..." } }
 */
export const autoTranslate = async (req, res) => {
    try {
        const { entityType, entityId, sourceLang, fields } = req.body;

        if (!entityType || !entityId || !sourceLang || !fields) {
            return res
                .status(400)
                .json({
                    success: false,
                    error: 'entityType, entityId, sourceLang, and fields are required',
                });
        }

        const allowedFields = TRANSLATABLE_FIELDS[entityType];
        if (!allowedFields) {
            return res
                .status(400)
                .json({ success: false, error: `Unknown entity type: ${entityType}` });
        }

        // Get Gemini API key from chatbot config or env
        const apiKey = await getGeminiApiKey();
        if (!apiKey) {
            return res.status(503).json({
                success: false,
                error: 'Gemini API key not configured. Please set it in the Chatbot settings or as GEMINI_API_KEY environment variable.',
            });
        }

        const targetLangs = SUPPORTED_LANGS.filter((l) => l !== sourceLang);
        const fieldsToTranslate = {};

        for (const [key, value] of Object.entries(fields)) {
            if (allowedFields.includes(key) && value && String(value).trim()) {
                fieldsToTranslate[key] = String(value).trim();
            }
        }

        if (Object.keys(fieldsToTranslate).length === 0) {
            return res
                .status(400)
                .json({ success: false, error: 'No translatable fields provided' });
        }

        const results = {};

        for (const targetLang of targetLangs) {
            try {
                const translated = await translateWithGemini(
                    apiKey,
                    fieldsToTranslate,
                    sourceLang,
                    targetLang
                );

                results[targetLang] = translated;

                // Save to DB
                for (const [fieldName, value] of Object.entries(translated)) {
                    if (value && String(value).trim()) {
                        await db.query(
                            `INSERT INTO content_translations (entity_type, entity_id, field_name, lang, value, auto_translated, updated_at)
                             VALUES ($1, $2, $3, $4, $5, 1, CURRENT_TIMESTAMP)
                             ON CONFLICT (entity_type, entity_id, field_name, lang)
                             DO UPDATE SET value = $5, auto_translated = 1, updated_at = CURRENT_TIMESTAMP`,
                            [entityType, entityId, fieldName, targetLang, String(value).trim()]
                        );
                    }
                }
            } catch (langError) {
                console.error(`Error translating to ${targetLang}:`, langError.message);
                results[targetLang] = { _error: langError.message };
            }
        }

        res.json({ success: true, data: results });
    } catch (error) {
        console.error('Error auto-translating:', error);
        res.status(500).json({ success: false, error: 'Failed to auto-translate' });
    }
};

/**
 * Delete all translations for an entity
 * DELETE /api/translations/:entityType/:entityId
 */
export const deleteTranslations = async (req, res) => {
    try {
        const { entityType, entityId } = req.params;

        await db.query(
            'DELETE FROM content_translations WHERE entity_type = $1 AND entity_id = $2',
            [entityType, entityId]
        );

        res.json({ success: true, message: 'Translations deleted' });
    } catch (error) {
        console.error('Error deleting translations:', error);
        res.status(500).json({ success: false, error: 'Failed to delete translations' });
    }
};

/**
 * Get translatable fields config
 * GET /api/translations/config
 */
export const getTranslatableFields = async (_req, res) => {
    res.json({
        success: true,
        data: {
            supported_languages: SUPPORTED_LANGS.map((l) => ({ code: l, name: LANG_NAMES[l] })),
            translatable_fields: TRANSLATABLE_FIELDS,
        },
    });
};

// ── Helpers ──

async function getGeminiApiKey() {
    // Check chatbot config in DB first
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

    // Fall back to env var
    return (process.env.GEMINI_API_KEY || '').trim() || null;
}

async function translateWithGemini(apiKey, fields, sourceLang, targetLang) {
    const sourceName = LANG_NAMES[sourceLang] || sourceLang;
    const targetName = LANG_NAMES[targetLang] || targetLang;

    const fieldEntries = Object.entries(fields);
    const fieldsJson = JSON.stringify(Object.fromEntries(fieldEntries), null, 2);

    const prompt = `You are a professional medical translator for a luxury plastic surgery clinic website (Art Medical Center in Szczecin, Poland).

Translate the following JSON fields from ${sourceName} to ${targetName}.
Keep the same JSON structure and field names. Only translate the values.
Maintain medical terminology accuracy and a premium, professional tone.
Do NOT add any explanation or markdown. Return ONLY valid JSON.

${fieldsJson}`;

    const requestBody = {
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
            temperature: 0.2,
            maxOutputTokens: 4096,
        },
    };

    const model = 'gemini-2.5-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

    const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(
            `Gemini API error (${response.status}): ${errorData.error?.message || response.statusText}`
        );
    }

    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!text) {
        throw new Error('Empty response from Gemini');
    }

    // Parse JSON from response (strip markdown code fences if present)
    const cleanText = text
        .replace(/```json\s*/g, '')
        .replace(/```\s*/g, '')
        .trim();

    try {
        return JSON.parse(cleanText);
    } catch {
        console.error('Failed to parse Gemini translation response:', cleanText);
        throw new Error('Invalid JSON in Gemini response');
    }
}

/**
 * Helper: Apply translations to an entity row based on requested language.
 * Used by other controllers to merge translations into API responses.
 */
export async function applyTranslationsToRow(row, entityType, lang) {
    if (!row || !lang || lang === 'pl') return row; // pl is the default/source language

    try {
        const { rows: translations } = await db.query(
            'SELECT field_name, value FROM content_translations WHERE entity_type = $1 AND entity_id = $2 AND lang = $3',
            [entityType, row.id, lang]
        );

        if (translations.length === 0) return row;

        const translated = { ...row };
        for (const t of translations) {
            if (t.field_name in translated) {
                translated[t.field_name] = t.value;
            }
        }
        return translated;
    } catch (error) {
        console.error('Error applying translations:', error.message);
        return row;
    }
}

/**
 * Helper: Apply translations to an array of entity rows.
 */
export async function applyTranslationsToRows(rows, entityType, lang) {
    if (!rows || rows.length === 0 || !lang || lang === 'pl') return rows;

    try {
        const ids = rows.map((r) => r.id);
        const placeholders = ids.map((_, i) => `$${i + 3}`).join(',');

        const { rows: translations } = await db.query(
            `SELECT entity_id, field_name, value FROM content_translations 
             WHERE entity_type = $1 AND lang = $2 AND entity_id IN (${placeholders})`,
            [entityType, lang, ...ids]
        );

        if (translations.length === 0) return rows;

        // Group translations by entity_id
        const translationMap = {};
        for (const t of translations) {
            if (!translationMap[t.entity_id]) translationMap[t.entity_id] = {};
            translationMap[t.entity_id][t.field_name] = t.value;
        }

        return rows.map((row) => {
            const entityTranslations = translationMap[row.id];
            if (!entityTranslations) return row;

            const translated = { ...row };
            for (const [field, value] of Object.entries(entityTranslations)) {
                if (field in translated) {
                    translated[field] = value;
                }
            }
            return translated;
        });
    } catch (error) {
        console.error('Error applying batch translations:', error.message);
        return rows;
    }
}
