import db from '../config/database.js';
import { getFileUrl, deleteFile, moveToCategory } from '../middleware/upload.js';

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
export const getAllServices = (req, res) => {
    try {
        const { category, active_only = 'true' } = req.query;

        let whereClause = '';
        const conditions = [];
        const params = [];

        if (active_only === 'true') {
            conditions.push('is_active = 1');
        }
        if (category) {
            conditions.push('category = ?');
            params.push(category);
        }

        if (conditions.length > 0) {
            whereClause = 'WHERE ' + conditions.join(' AND ');
        }

        const services = db.prepare(`
      SELECT * FROM services ${whereClause}
      ORDER BY category, name
    `).all(...params);

        res.json({ success: true, data: services });
    } catch (error) {
        console.error('Error fetching services:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch services' });
    }
};

/**
 * Get service categories
 * GET /api/services/categories
 */
export const getCategories = (req, res) => {
    try {
        const categories = db.prepare(`
      SELECT category, COUNT(*) as count 
      FROM services 
      WHERE is_active = 1 AND category IS NOT NULL
      GROUP BY category
    `).all();
        res.json({ success: true, data: categories });
    } catch (error) {
        console.error('Error fetching categories:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch categories' });
    }
};

/**
 * Get single service by slug or ID
 * GET /api/services/:slug
 */
export const getServiceBySlug = (req, res) => {
    try {
        const service = db.prepare(`
      SELECT * FROM services WHERE slug = ? OR id = ?
    `).get(req.params.slug, req.params.slug);

        if (!service) {
            return res.status(404).json({ success: false, error: 'Service not found' });
        }
        res.json({ success: true, data: service });
    } catch (error) {
        console.error('Error fetching service:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch service' });
    }
};

/**
 * Create service (admin only)
 * POST /api/services
 */
export const createService = (req, res) => {
    try {
        const { name, description, duration_minutes, price, category, requires_consultation } = req.body;

        if (!name || !price) {
            return res.status(400).json({ success: false, error: 'Name and price are required' });
        }

        let slug = generateSlug(name);
        const existing = db.prepare('SELECT id FROM services WHERE slug = ?').get(slug);
        if (existing) {
            slug = `${slug}-${Date.now()}`;
        }

        if (req.file) {
            moveToCategory(req.file.filename, 'services');
        }
        const image_url = req.file ? getFileUrl(req.file.filename, 'services') : null;

        const result = db.prepare(`
      INSERT INTO services (name, slug, description, duration_minutes, price, category, image_url, requires_consultation)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
            name,
            slug,
            description || null,
            duration_minutes || 60,
            parseFloat(price),
            category || null,
            image_url,
            requires_consultation === 'true' || requires_consultation === true ? 1 : 0
        );

        const newService = db.prepare('SELECT * FROM services WHERE id = ?').get(result.lastInsertRowid);
        res.status(201).json({ success: true, data: newService });
    } catch (error) {
        console.error('Error creating service:', error);
        res.status(500).json({ success: false, error: 'Failed to create service' });
    }
};

/**
 * Update service (admin only)
 * PUT /api/services/:id
 */
export const updateService = (req, res) => {
    try {
        const existing = db.prepare('SELECT * FROM services WHERE id = ?').get(req.params.id);
        if (!existing) {
            return res.status(404).json({ success: false, error: 'Service not found' });
        }

        const { name, description, duration_minutes, price, category, is_active, requires_consultation } = req.body;
        let image_url = existing.image_url;

        if (req.file) {
            if (existing.image_url) {
                deleteFile(existing.image_url.replace('/uploads/', ''));
            }
            moveToCategory(req.file.filename, 'services');
            image_url = getFileUrl(req.file.filename, 'services');
        }

        const newIsActive = is_active !== undefined ? (is_active === 'false' || is_active === false ? 0 : 1) : existing.is_active;
        const newRequiresConsultation = requires_consultation !== undefined ? (requires_consultation === 'false' || requires_consultation === false ? 0 : 1) : existing.requires_consultation;

        db.prepare(`
      UPDATE services SET 
        name = ?, description = ?, duration_minutes = ?, price = ?, 
        category = ?, image_url = ?, is_active = ?, requires_consultation = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
            name || existing.name,
            description !== undefined ? description : existing.description,
            duration_minutes || existing.duration_minutes,
            price !== undefined ? parseFloat(price) : existing.price,
            category !== undefined ? category : existing.category,
            image_url,
            newIsActive,
            newRequiresConsultation,
            req.params.id
        );

        const updated = db.prepare('SELECT * FROM services WHERE id = ?').get(req.params.id);
        res.json({ success: true, data: updated });
    } catch (error) {
        console.error('Error updating service:', error);
        res.status(500).json({ success: false, error: 'Failed to update service' });
    }
};

/**
 * Delete service (admin only)
 * DELETE /api/services/:id
 */
export const deleteService = (req, res) => {
    try {
        const existing = db.prepare('SELECT * FROM services WHERE id = ?').get(req.params.id);
        if (!existing) {
            return res.status(404).json({ success: false, error: 'Service not found' });
        }

        if (existing.image_url) {
            deleteFile(existing.image_url.replace('/uploads/', ''));
        }

        db.prepare('DELETE FROM services WHERE id = ?').run(req.params.id);
        res.json({ success: true, message: 'Service deleted successfully' });
    } catch (error) {
        console.error('Error deleting service:', error);
        res.status(500).json({ success: false, error: 'Failed to delete service' });
    }
};
