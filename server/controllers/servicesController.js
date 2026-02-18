import db from '../config/database.js';
import { persistFile, removeFile } from '../middleware/upload.js';
import { applyTranslationsToRows, applyTranslationsToRow } from './translationsController.js';

// Generate slug from name
const generateSlug = (name) => {
    return name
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
 * Get all services
 * GET /api/services
 */
export const getAllServices = async (req, res) => {
    try {
        const { category, active_only = 'true' } = req.query;

        let whereClause = '';
        const conditions = [];
        const params = [];
        let paramIdx = 1;

        if (active_only === 'true') {
            conditions.push('is_active = 1');
        }
        if (category) {
            conditions.push(`category = $${paramIdx++}`);
            params.push(category);
        }

        if (conditions.length > 0) {
            whereClause = 'WHERE ' + conditions.join(' AND ');
        }

        const { rows } = await db.query(
            `
      SELECT * FROM services ${whereClause}
      ORDER BY category, name
    `,
            params
        );

        const lang = req.query.lang;
        const translatedRows = await applyTranslationsToRows(rows, 'services', lang);
        res.json({ success: true, data: translatedRows });
    } catch (error) {
        console.error('Error fetching services:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch services' });
    }
};

/**
 * Get service categories
 * GET /api/services/categories
 */
export const getCategories = async (req, res) => {
    try {
        const { rows } = await db.query(`
      SELECT category, COUNT(*) as count 
      FROM services 
      WHERE is_active = 1 AND category IS NOT NULL
      GROUP BY category
    `);
        res.json({ success: true, data: rows });
    } catch (error) {
        console.error('Error fetching categories:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch categories' });
    }
};

/**
 * Get single service by slug or ID
 * GET /api/services/:slug
 */
export const getServiceBySlug = async (req, res) => {
    try {
        const { rows } = await db.query(
            `
      SELECT * FROM services WHERE slug = $1 OR id = $2
    `,
            [req.params.slug, isNaN(req.params.slug) ? -1 : req.params.slug]
        );

        if (!rows[0]) {
            return res.status(404).json({ success: false, error: 'Service not found' });
        }
        const lang = req.query.lang;
        const translatedRow = await applyTranslationsToRow(rows[0], 'services', lang);
        res.json({ success: true, data: translatedRow });
    } catch (error) {
        console.error('Error fetching service:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch service' });
    }
};

/**
 * Create service (admin only)
 * POST /api/services
 */
export const createService = async (req, res) => {
    try {
        const { name, description, duration_minutes, price, category, requires_consultation } =
            req.body;

        if (!name || !price) {
            return res.status(400).json({ success: false, error: 'Name and price are required' });
        }

        let slug = generateSlug(name);
        const { rows: existingRows } = await db.query('SELECT id FROM services WHERE slug = $1', [
            slug,
        ]);
        if (existingRows[0]) {
            slug = `${slug}-${Date.now()}`;
        }

        const image_url = req.file ? (await persistFile(req.file, 'services')).url : null;

        const { rows } = await db.query(
            `
      INSERT INTO services (name, slug, description, duration_minutes, price, category, image_url, requires_consultation)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *
    `,
            [
                name,
                slug,
                description || null,
                duration_minutes || 60,
                parseFloat(price),
                category || null,
                image_url,
                requires_consultation === 'true' || requires_consultation === true ? 1 : 0,
            ]
        );

        res.status(201).json({ success: true, data: rows[0] });
    } catch (error) {
        console.error('Error creating service:', error);
        res.status(500).json({ success: false, error: 'Failed to create service' });
    }
};

/**
 * Update service (admin only)
 * PUT /api/services/:id
 */
export const updateService = async (req, res) => {
    try {
        const { rows: existingRows } = await db.query('SELECT * FROM services WHERE id = $1', [
            req.params.id,
        ]);
        const existing = existingRows[0];
        if (!existing) {
            return res.status(404).json({ success: false, error: 'Service not found' });
        }

        const {
            name,
            description,
            duration_minutes,
            price,
            category,
            is_active,
            requires_consultation,
        } = req.body;
        let image_url = existing.image_url;

        if (req.file) {
            if (existing.image_url) {
                await removeFile(existing.image_url);
            }
            image_url = (await persistFile(req.file, 'services')).url;
        }

        const newIsActive =
            is_active !== undefined
                ? is_active === 'false' || is_active === false
                    ? 0
                    : 1
                : existing.is_active;
        const newRequiresConsultation =
            requires_consultation !== undefined
                ? requires_consultation === 'false' || requires_consultation === false
                    ? 0
                    : 1
                : existing.requires_consultation;

        await db.query(
            `
      UPDATE services SET 
        name = $1, description = $2, duration_minutes = $3, price = $4, 
        category = $5, image_url = $6, is_active = $7, requires_consultation = $8,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $9
    `,
            [
                name || existing.name,
                description !== undefined ? description : existing.description,
                duration_minutes || existing.duration_minutes,
                price !== undefined ? parseFloat(price) : existing.price,
                category !== undefined ? category : existing.category,
                image_url,
                newIsActive,
                newRequiresConsultation,
                req.params.id,
            ]
        );

        const { rows } = await db.query('SELECT * FROM services WHERE id = $1', [req.params.id]);
        res.json({ success: true, data: rows[0] });
    } catch (error) {
        console.error('Error updating service:', error);
        res.status(500).json({ success: false, error: 'Failed to update service' });
    }
};

/**
 * Delete service (admin only)
 * DELETE /api/services/:id
 */
export const deleteService = async (req, res) => {
    try {
        const { rows } = await db.query('SELECT * FROM services WHERE id = $1', [req.params.id]);
        const existing = rows[0];
        if (!existing) {
            return res.status(404).json({ success: false, error: 'Service not found' });
        }

        if (existing.image_url) {
            await removeFile(existing.image_url);
        }

        await db.query('DELETE FROM services WHERE id = $1', [req.params.id]);
        res.json({ success: true, message: 'Service deleted successfully' });
    } catch (error) {
        console.error('Error deleting service:', error);
        res.status(500).json({ success: false, error: 'Failed to delete service' });
    }
};
