import db from '../config/database.js';

/**
 * Testimonials Controller
 * Handles CRUD for patient reviews (manual + ZnanyLekarz/Google imports)
 * with Gemini-powered auto-translation into PL/EN/DE.
 */

const MAX_RETRIES = 2;
const TIMEOUT_MS = 30000;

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

async function callGemini(apiKey, prompt) {
    const model = 'gemini-2.5-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
    const body = {
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.2, maxOutputTokens: 1024, responseMimeType: 'application/json' },
    };

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
        try {
            const controller = new AbortController();
            const tid = setTimeout(() => controller.abort(), TIMEOUT_MS);
            const res = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
                signal: controller.signal,
            });
            clearTimeout(tid);

            if (!res.ok) {
                const err = await res.json().catch(() => ({}));
                if (res.status === 429 && attempt < MAX_RETRIES) {
                    await new Promise((r) => setTimeout(r, 2000 * (attempt + 1)));
                    continue;
                }
                throw new Error(`Gemini error ${res.status}: ${err.error?.message || res.statusText}`);
            }

            const data = await res.json();
            const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
            if (!text?.trim()) throw new Error('Empty Gemini response');

            const clean = text.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
            return JSON.parse(clean);
        } catch (err) {
            if (err.name === 'AbortError' && attempt < MAX_RETRIES) continue;
            if (attempt >= MAX_RETRIES) throw err;
        }
    }
}

/**
 * GET /api/testimonials
 * Public: returns visible testimonials, paginated
 * Admin: returns all with ?all=true
 */
export const getTestimonials = async (req, res) => {
    try {
        const { all, page = 1, limit = 20, source, lang } = req.query;
        const offset = (parseInt(page) - 1) * parseInt(limit);
        const isAdmin = all === 'true' && req.user;

        const conditions = [];
        const params = [];

        if (!isAdmin) {
            conditions.push('t.is_visible = 1');
        }
        if (source) {
            params.push(source);
            conditions.push(`t.source = $${params.length}`);
        }

        const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

        const countRes = await db.query(
            `SELECT COUNT(*) as count FROM testimonials t ${where}`,
            params
        );
        const total = parseInt(countRes.rows[0].count);

        params.push(parseInt(limit));
        params.push(offset);

        const { rows } = await db.query(
            `SELECT t.*
             FROM testimonials t
             ${where}
             ORDER BY t.order_index ASC, t.created_at DESC
             LIMIT $${params.length - 1} OFFSET $${params.length}`,
            params
        );

        // Apply translations if lang requested (non-PL)
        let items = rows;
        if (lang && lang !== 'pl') {
            const ids = rows.map((r) => r.id);
            if (ids.length > 0) {
                const placeholders = ids.map((_, i) => `$${i + 2}`).join(', ');
                const { rows: translations } = await db.query(
                    `SELECT entity_id, field_name, value
                     FROM content_translations
                     WHERE entity_type = 'testimonials' AND lang = $1 AND entity_id IN (${placeholders})`,
                    [lang, ...ids]
                );
                const tMap = {};
                for (const t of translations) {
                    if (!tMap[t.entity_id]) tMap[t.entity_id] = {};
                    tMap[t.entity_id][t.field_name] = t.value;
                }
                items = rows.map((r) => ({
                    ...r,
                    content: tMap[r.id]?.content || r.content,
                    author: tMap[r.id]?.author || r.author,
                    procedure_name: tMap[r.id]?.procedure_name || r.procedure_name,
                }));
            }
        }

        res.json({
            success: true,
            data: items,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                pages: Math.ceil(total / parseInt(limit)),
            },
        });
    } catch (error) {
        console.error('Error fetching testimonials:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch testimonials' });
    }
};

/**
 * GET /api/testimonials/:id
 */
export const getTestimonial = async (req, res) => {
    try {
        const { rows } = await db.query('SELECT * FROM testimonials WHERE id = $1', [req.params.id]);
        if (!rows[0]) return res.status(404).json({ success: false, error: 'Not found' });
        res.json({ success: true, data: rows[0] });
    } catch (error) {
        console.error('Error fetching testimonial:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch testimonial' });
    }
};

/**
 * POST /api/testimonials
 * Admin: create a manual testimonial
 */
export const createTestimonial = async (req, res) => {
    try {
        const { author, content, rating = 5, source = 'manual', external_id, procedure_name, is_visible = 1, order_index = 0, review_date } = req.body;

        if (!author || !content) {
            return res.status(400).json({ success: false, error: 'author and content are required' });
        }

        const ratingInt = Math.min(5, Math.max(1, parseInt(rating) || 5));
        const reviewDateVal = review_date ? new Date(review_date) : null;

        const { rows } = await db.query(
            `INSERT INTO testimonials (author, content, rating, source, external_id, procedure_name, is_visible, order_index, review_date)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
             RETURNING *`,
            [author, content, ratingInt, source, external_id || null, procedure_name || null, is_visible ? 1 : 0, order_index, reviewDateVal]
        );

        res.status(201).json({ success: true, data: rows[0] });
    } catch (error) {
        if (error.code === '23505') {
            return res.status(409).json({ success: false, error: 'Testimonial with this external_id already exists' });
        }
        console.error('Error creating testimonial:', error);
        res.status(500).json({ success: false, error: 'Failed to create testimonial' });
    }
};

/**
 * PUT /api/testimonials/:id
 * Admin: update a testimonial
 */
export const updateTestimonial = async (req, res) => {
    try {
        const { author, content, rating, source, external_id, procedure_name, is_visible, order_index, review_date } = req.body;

        const existing = await db.query('SELECT * FROM testimonials WHERE id = $1', [req.params.id]);
        if (!existing.rows[0]) return res.status(404).json({ success: false, error: 'Not found' });

        const cur = existing.rows[0];
        const ratingInt = rating !== undefined ? Math.min(5, Math.max(1, parseInt(rating) || 5)) : cur.rating;
        const reviewDateVal = review_date !== undefined ? (review_date ? new Date(review_date) : null) : cur.review_date;

        const { rows } = await db.query(
            `UPDATE testimonials
             SET author = $1, content = $2, rating = $3, source = $4,
                 external_id = $5, procedure_name = $6, is_visible = $7,
                 order_index = $8, review_date = $9, updated_at = CURRENT_TIMESTAMP
             WHERE id = $10
             RETURNING *`,
            [
                author ?? cur.author,
                content ?? cur.content,
                ratingInt,
                source ?? cur.source,
                external_id !== undefined ? external_id : cur.external_id,
                procedure_name !== undefined ? procedure_name : cur.procedure_name,
                is_visible !== undefined ? (is_visible ? 1 : 0) : cur.is_visible,
                order_index !== undefined ? order_index : cur.order_index,
                reviewDateVal,
                req.params.id,
            ]
        );

        res.json({ success: true, data: rows[0] });
    } catch (error) {
        console.error('Error updating testimonial:', error);
        res.status(500).json({ success: false, error: 'Failed to update testimonial' });
    }
};

/**
 * DELETE /api/testimonials/:id
 * Admin: delete a testimonial and its translations
 */
export const deleteTestimonial = async (req, res) => {
    try {
        const { rows } = await db.query('SELECT id FROM testimonials WHERE id = $1', [req.params.id]);
        if (!rows[0]) return res.status(404).json({ success: false, error: 'Not found' });

        await db.query(
            "DELETE FROM content_translations WHERE entity_type = 'testimonials' AND entity_id = $1",
            [req.params.id]
        );
        await db.query('DELETE FROM testimonials WHERE id = $1', [req.params.id]);

        res.json({ success: true, message: 'Testimonial deleted' });
    } catch (error) {
        console.error('Error deleting testimonial:', error);
        res.status(500).json({ success: false, error: 'Failed to delete testimonial' });
    }
};

/**
 * POST /api/testimonials/:id/translate
 * Admin: auto-translate a testimonial into EN + DE using Gemini
 */
export const translateTestimonial = async (req, res) => {
    try {
        const { rows } = await db.query('SELECT * FROM testimonials WHERE id = $1', [req.params.id]);
        if (!rows[0]) return res.status(404).json({ success: false, error: 'Not found' });

        const testimonial = rows[0];
        const apiKey = await getGeminiApiKey();
        if (!apiKey) {
            return res.status(503).json({ success: false, error: 'Gemini API key not configured' });
        }

        const prompt = `You are a professional medical translator for a luxury aesthetic medicine clinic (Art Medical Center, Szczecin, Poland).

Translate the following patient testimonial from Polish into English and German.
Keep the tone authentic, warm, and patient-like. Do not over-formalize.
Preserve the author name and procedure name as-is (do not translate proper nouns).

INPUT:
- author: "${testimonial.author}"
- content: "${testimonial.content}"
- procedure_name: "${testimonial.procedure_name || ''}"

Return a JSON object with this exact structure:
{
  "en": { "content": "...", "author": "...", "procedure_name": "..." },
  "de": { "content": "...", "author": "...", "procedure_name": "..." }
}

Rules:
1. Return ONLY valid JSON, no markdown fences.
2. Keep author name identical across all languages.
3. Translate procedure_name if it is a Polish medical term, otherwise keep as-is.
4. Maintain a genuine patient voice.`;

        const result = await callGemini(apiKey, prompt);

        const langs = ['en', 'de'];
        const fields = ['content', 'author', 'procedure_name'];
        let savedCount = 0;

        for (const lang of langs) {
            if (!result[lang]) continue;
            for (const field of fields) {
                const value = result[lang][field];
                if (!value) continue;
                await db.query(
                    `INSERT INTO content_translations (entity_type, entity_id, field_name, lang, value, auto_translated)
                     VALUES ('testimonials', $1, $2, $3, $4, 1)
                     ON CONFLICT (entity_type, entity_id, field_name, lang)
                     DO UPDATE SET value = EXCLUDED.value, auto_translated = 1, updated_at = CURRENT_TIMESTAMP`,
                    [testimonial.id, field, lang, value]
                );
                savedCount++;
            }
        }

        res.json({ success: true, data: result, saved: savedCount });
    } catch (error) {
        console.error('Error translating testimonial:', error);
        res.status(502).json({ success: false, error: error.message || 'Translation failed' });
    }
};

/**
 * POST /api/testimonials/sync
 * Admin: bulk-import testimonials from external source (ZnanyLekarz scrape payload)
 * Body: { reviews: [{ author, content, rating, source, external_id, procedure_name }] }
 * Returns: { inserted, skipped, errors }
 */
export const syncTestimonials = async (req, res) => {
    try {
        const { reviews } = req.body;

        if (!Array.isArray(reviews) || reviews.length === 0) {
            return res.status(400).json({ success: false, error: 'reviews array is required' });
        }

        if (reviews.length > 200) {
            return res.status(400).json({ success: false, error: 'Max 200 reviews per sync batch' });
        }

        let inserted = 0;
        let skipped = 0;
        const errors = [];

        for (const review of reviews) {
            try {
                const { author, content, rating = 5, source = 'ZnanyLekarz', external_id, procedure_name, review_date } = review;

                if (!author || !content) {
                    errors.push({ external_id, error: 'Missing author or content' });
                    continue;
                }

                const ratingInt = Math.min(5, Math.max(1, parseInt(rating) || 5));
                const reviewDateVal = review_date ? new Date(review_date) : null;

                await db.query(
                    `INSERT INTO testimonials (author, content, rating, source, external_id, procedure_name, is_visible, order_index, review_date)
                     VALUES ($1, $2, $3, $4, $5, $6, 1, 0, $7)
                     ON CONFLICT (source, external_id) DO UPDATE SET review_date = EXCLUDED.review_date WHERE testimonials.review_date IS NULL`,
                    [author, content, ratingInt, source, external_id || null, procedure_name || null, reviewDateVal]
                );

                const check = await db.query(
                    'SELECT id FROM testimonials WHERE source = $1 AND external_id = $2',
                    [source, external_id || null]
                );

                if (check.rows[0]) {
                    inserted++;
                } else {
                    skipped++;
                }
            } catch (err) {
                errors.push({ external_id: review.external_id, error: err.message });
            }
        }

        res.json({ success: true, data: { inserted, skipped, errors } });
    } catch (error) {
        console.error('Error syncing testimonials:', error);
        res.status(500).json({ success: false, error: 'Sync failed' });
    }
};

/**
 * PATCH /api/testimonials/:id/visibility
 * Admin: toggle visibility
 */
export const toggleVisibility = async (req, res) => {
    try {
        const { rows } = await db.query('SELECT is_visible FROM testimonials WHERE id = $1', [req.params.id]);
        if (!rows[0]) return res.status(404).json({ success: false, error: 'Not found' });

        const newVal = rows[0].is_visible ? 0 : 1;
        const { rows: updated } = await db.query(
            'UPDATE testimonials SET is_visible = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
            [newVal, req.params.id]
        );

        res.json({ success: true, data: updated[0] });
    } catch (error) {
        console.error('Error toggling visibility:', error);
        res.status(500).json({ success: false, error: 'Failed to toggle visibility' });
    }
};
