import db from '../config/database.js';
import { persistFile, removeFile } from '../middleware/upload.js';
import { applyTranslationsToRows, applyTranslationsToRow } from './translationsController.js';

// Generate slug from title
const generateSlug = (title) => {
    return title
        .toLowerCase()
        .replace(/[ąàáâãäå]/g, 'a')
        .replace(/[ęèéêë]/g, 'e')
        .replace(/[ìíîï]/g, 'i')
        .replace(/[ółòóôõö]/g, 'o')
        .replace(/[ùúûü]/g, 'u')
        .replace(/[ćç]/g, 'c')
        .replace(/[ńñ]/g, 'n')
        .replace(/[śš]/g, 's')
        .replace(/[źżž]/g, 'z')
        .replace(/[łľ]/g, 'l')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .substring(0, 100);
};

/**
 * Get all news articles
 * GET /api/news
 */
export const getAllNews = async (req, res) => {
    try {
        const { page = 1, limit = 10, published_only = 'true' } = req.query;
        const offset = (page - 1) * limit;

        let whereClause = '';
        if (published_only === 'true') {
            // Postgres booleans must be compared against TRUE/FALSE, not integer 1/0
            whereClause = 'WHERE is_published = TRUE';
        }

        const totalResult = await db.query(`SELECT COUNT(*) as count FROM news ${whereClause}`);
        const total = parseInt(totalResult.rows[0].count);

        const { rows: news } = await db.query(
            `
      SELECT n.*, s.name as author_name 
      FROM news n 
      LEFT JOIN staff s ON n.author_id = s.id 
      ${whereClause}
      ORDER BY published_at DESC, created_at DESC
      LIMIT $1 OFFSET $2
    `,
            [parseInt(limit), offset]
        );

        const lang = req.query.lang;
        const translatedNews = await applyTranslationsToRows(news, 'news', lang);

        res.json({
            success: true,
            data: translatedNews,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                totalPages: Math.ceil(total / limit),
            },
        });
    } catch (error) {
        console.error('Error fetching news:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch news' });
    }
};

/**
 * Get single news article by slug or ID
 * GET /api/news/:slug
 */
export const getNewsBySlug = async (req, res) => {
    try {
        const { rows } = await db.query(
            `
      SELECT n.*, s.name as author_name 
      FROM news n 
      LEFT JOIN staff s ON n.author_id = s.id 
      WHERE n.slug = $1 OR n.id = $2
    `,
            [req.params.slug, isNaN(req.params.slug) ? -1 : req.params.slug]
        );

        if (!rows[0]) {
            return res.status(404).json({ success: false, error: 'Article not found' });
        }
        const lang = req.query.lang;
        const translatedRow = await applyTranslationsToRow(rows[0], 'news', lang);
        res.json({ success: true, data: translatedRow });
    } catch (error) {
        console.error('Error fetching article:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch article' });
    }
};

/**
 * Create news article (admin only)
 * POST /api/news
 */
export const createNews = async (req, res) => {
    try {
        const { title, excerpt, content, author_id, is_published } = req.body;

        if (!title || !content) {
            return res
                .status(400)
                .json({ success: false, error: 'Title and content are required' });
        }

        let slug = generateSlug(title);
        // Ensure unique slug
        const { rows: existingRows } = await db.query('SELECT id FROM news WHERE slug = $1', [
            slug,
        ]);
        if (existingRows[0]) {
            slug = `${slug}-${Date.now()}`;
        }

        const image_url = req.file ? (await persistFile(req.file, 'news')).url : null;
        const published = is_published === 'true' || is_published === true;
        const published_at = published ? new Date().toISOString() : null;

        const { rows } = await db.query(
            `
      INSERT INTO news (title, slug, excerpt, content, image_url, author_id, is_published, published_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *
    `,
            [
                title,
                slug,
                excerpt || null,
                content,
                image_url,
                author_id || null,
                published ? 1 : 0,
                published_at,
            ]
        );

        res.status(201).json({ success: true, data: rows[0] });
    } catch (error) {
        console.error('Error creating article:', error);
        res.status(500).json({ success: false, error: 'Failed to create article' });
    }
};

/**
 * Update news article (admin only)
 * PUT /api/news/:id
 */
export const updateNews = async (req, res) => {
    try {
        const { rows: existingRows } = await db.query('SELECT * FROM news WHERE id = $1', [
            req.params.id,
        ]);
        const existing = existingRows[0];
        if (!existing) {
            return res.status(404).json({ success: false, error: 'Article not found' });
        }

        const { title, excerpt, content, author_id, is_published } = req.body;
        let image_url = existing.image_url;

        if (req.file) {
            if (existing.image_url) {
                await removeFile(existing.image_url);
            }
            image_url = (await persistFile(req.file, 'news')).url;
        }

        const published = is_published === 'true' || is_published === true;
        let published_at = existing.published_at;
        if (published && !existing.is_published) {
            published_at = new Date().toISOString();
        }

        await db.query(
            `
      UPDATE news SET 
        title = $1, excerpt = $2, content = $3, image_url = $4, 
        author_id = $5, is_published = $6, published_at = $7, updated_at = CURRENT_TIMESTAMP
      WHERE id = $8
    `,
            [
                title || existing.title,
                excerpt !== undefined ? excerpt : existing.excerpt,
                content || existing.content,
                image_url,
                author_id !== undefined ? author_id : existing.author_id,
                published ? 1 : 0,
                published_at,
                req.params.id,
            ]
        );

        const { rows } = await db.query('SELECT * FROM news WHERE id = $1', [req.params.id]);
        res.json({ success: true, data: rows[0] });
    } catch (error) {
        console.error('Error updating article:', error);
        res.status(500).json({ success: false, error: 'Failed to update article' });
    }
};

/**
 * Delete news article (admin only)
 * DELETE /api/news/:id
 */
export const deleteNews = async (req, res) => {
    try {
        const { rows } = await db.query('SELECT * FROM news WHERE id = $1', [req.params.id]);
        const existing = rows[0];
        if (!existing) {
            return res.status(404).json({ success: false, error: 'Article not found' });
        }

        if (existing.image_url) {
            await removeFile(existing.image_url);
        }

        await db.query('DELETE FROM news WHERE id = $1', [req.params.id]);
        res.json({ success: true, message: 'Article deleted successfully' });
    } catch (error) {
        console.error('Error deleting article:', error);
        res.status(500).json({ success: false, error: 'Failed to delete article' });
    }
};
