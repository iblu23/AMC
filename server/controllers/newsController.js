import db from '../config/database.js';
import { getFileUrl, deleteFile, moveToCategory } from '../middleware/upload.js';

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
export const getAllNews = (req, res) => {
    try {
        const { page = 1, limit = 10, published_only = 'true' } = req.query;
        const offset = (page - 1) * limit;

        let whereClause = '';
        if (published_only === 'true') {
            whereClause = 'WHERE is_published = 1';
        }

        const total = db.prepare(`SELECT COUNT(*) as count FROM news ${whereClause}`).get().count;

        const news = db.prepare(`
      SELECT n.*, s.name as author_name 
      FROM news n 
      LEFT JOIN staff s ON n.author_id = s.id 
      ${whereClause}
      ORDER BY published_at DESC, created_at DESC
      LIMIT ? OFFSET ?
    `).all(parseInt(limit), offset);

        res.json({
            success: true,
            data: news,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                totalPages: Math.ceil(total / limit)
            }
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
export const getNewsBySlug = (req, res) => {
    try {
        const news = db.prepare(`
      SELECT n.*, s.name as author_name 
      FROM news n 
      LEFT JOIN staff s ON n.author_id = s.id 
      WHERE n.slug = ? OR n.id = ?
    `).get(req.params.slug, req.params.slug);

        if (!news) {
            return res.status(404).json({ success: false, error: 'Article not found' });
        }
        res.json({ success: true, data: news });
    } catch (error) {
        console.error('Error fetching article:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch article' });
    }
};

/**
 * Create news article (admin only)
 * POST /api/news
 */
export const createNews = (req, res) => {
    try {
        const { title, excerpt, content, author_id, is_published } = req.body;

        if (!title || !content) {
            return res.status(400).json({ success: false, error: 'Title and content are required' });
        }

        let slug = generateSlug(title);
        // Ensure unique slug
        const existing = db.prepare('SELECT id FROM news WHERE slug = ?').get(slug);
        if (existing) {
            slug = `${slug}-${Date.now()}`;
        }

        if (req.file) {
            moveToCategory(req.file.filename, 'news');
        }
        const image_url = req.file ? getFileUrl(req.file.filename, 'news') : null;
        const published = is_published === 'true' || is_published === true;
        const published_at = published ? new Date().toISOString() : null;

        const result = db.prepare(`
      INSERT INTO news (title, slug, excerpt, content, image_url, author_id, is_published, published_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(title, slug, excerpt || null, content, image_url, author_id || null, published ? 1 : 0, published_at);

        const newArticle = db.prepare('SELECT * FROM news WHERE id = ?').get(result.lastInsertRowid);
        res.status(201).json({ success: true, data: newArticle });
    } catch (error) {
        console.error('Error creating article:', error);
        res.status(500).json({ success: false, error: 'Failed to create article' });
    }
};

/**
 * Update news article (admin only)
 * PUT /api/news/:id
 */
export const updateNews = (req, res) => {
    try {
        const existing = db.prepare('SELECT * FROM news WHERE id = ?').get(req.params.id);
        if (!existing) {
            return res.status(404).json({ success: false, error: 'Article not found' });
        }

        const { title, excerpt, content, author_id, is_published } = req.body;
        let image_url = existing.image_url;

        if (req.file) {
            if (existing.image_url) {
                deleteFile(existing.image_url.replace('/uploads/', ''));
            }
            moveToCategory(req.file.filename, 'news');
            image_url = getFileUrl(req.file.filename, 'news');
        }

        const published = is_published === 'true' || is_published === true;
        let published_at = existing.published_at;
        if (published && !existing.is_published) {
            published_at = new Date().toISOString();
        }

        db.prepare(`
      UPDATE news SET 
        title = ?, excerpt = ?, content = ?, image_url = ?, 
        author_id = ?, is_published = ?, published_at = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
            title || existing.title,
            excerpt !== undefined ? excerpt : existing.excerpt,
            content || existing.content,
            image_url,
            author_id !== undefined ? author_id : existing.author_id,
            published ? 1 : 0,
            published_at,
            req.params.id
        );

        const updated = db.prepare('SELECT * FROM news WHERE id = ?').get(req.params.id);
        res.json({ success: true, data: updated });
    } catch (error) {
        console.error('Error updating article:', error);
        res.status(500).json({ success: false, error: 'Failed to update article' });
    }
};

/**
 * Delete news article (admin only)
 * DELETE /api/news/:id
 */
export const deleteNews = (req, res) => {
    try {
        const existing = db.prepare('SELECT * FROM news WHERE id = ?').get(req.params.id);
        if (!existing) {
            return res.status(404).json({ success: false, error: 'Article not found' });
        }

        if (existing.image_url) {
            deleteFile(existing.image_url.replace('/uploads/', ''));
        }

        db.prepare('DELETE FROM news WHERE id = ?').run(req.params.id);
        res.json({ success: true, message: 'Article deleted successfully' });
    } catch (error) {
        console.error('Error deleting article:', error);
        res.status(500).json({ success: false, error: 'Failed to delete article' });
    }
};
