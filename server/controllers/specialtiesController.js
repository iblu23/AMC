import db from '../config/database.js';
import { persistFile, removeFile } from '../middleware/upload.js';

/**
 * Get all active specialties (public)
 * GET /api/specialties
 */
export const getAllSpecialties = async (req, res) => {
    try {
        const { active_only = 'true' } = req.query;

        let whereClause = '';
        if (active_only === 'true') {
            whereClause = 'WHERE is_active = 1';
        }

        const { rows } = await db.query(
            `SELECT * FROM specialties ${whereClause} ORDER BY order_index ASC`
        );
        res.json({ success: true, data: rows });
    } catch (error) {
        console.error('Error fetching specialties:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch specialties' });
    }
};

/**
 * Get single specialty
 * GET /api/specialties/:id
 */
export const getSpecialty = async (req, res) => {
    try {
        const { rows } = await db.query('SELECT * FROM specialties WHERE id = $1', [req.params.id]);
        if (!rows[0]) {
            return res.status(404).json({ success: false, error: 'Specialty not found' });
        }
        res.json({ success: true, data: rows[0] });
    } catch (error) {
        console.error('Error fetching specialty:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch specialty' });
    }
};

/**
 * Create specialty (admin only)
 * POST /api/specialties
 */
export const createSpecialty = async (req, res) => {
    try {
        const { label_key, order_index = 0, is_active = 1, panel_image_url = null } = req.body;

        if (!label_key) {
            return res.status(400).json({ success: false, error: 'label_key is required' });
        }

        let image_url = null;
        if (req.file) {
            const result = await persistFile(req.file, 'specialties');
            image_url = result.url;
        }

        const { rows } = await db.query(
            `
            INSERT INTO specialties (label_key, image_url, order_index, is_active, panel_image_url)
            VALUES ($1, $2, $3, $4, $5) RETURNING *
        `,
            [label_key, image_url, parseInt(order_index), is_active ? 1 : 0, panel_image_url]
        );

        res.status(201).json({ success: true, data: rows[0] });
    } catch (error) {
        console.error('Error creating specialty:', error);
        res.status(500).json({ success: false, error: 'Failed to create specialty' });
    }
};

/**
 * Update specialty (admin only)
 * PUT /api/specialties/:id
 */
export const updateSpecialty = async (req, res) => {
    try {
        const { rows: existingRows } = await db.query('SELECT * FROM specialties WHERE id = $1', [
            req.params.id,
        ]);
        const existing = existingRows[0];
        if (!existing) {
            return res.status(404).json({ success: false, error: 'Specialty not found' });
        }

        const { label_key, order_index, is_active, panel_image_url } = req.body;
        let image_url = existing.image_url;

        if (req.file) {
            if (existing.image_url) {
                await removeFile(existing.image_url);
            }
            const result = await persistFile(req.file, 'specialties');
            image_url = result.url;
        }

        await db.query(
            `
            UPDATE specialties SET
                label_key = $1, image_url = $2, order_index = $3, is_active = $4, panel_image_url = $5, updated_at = CURRENT_TIMESTAMP
            WHERE id = $6
        `,
            [
                label_key || existing.label_key,
                image_url,
                order_index !== undefined ? parseInt(order_index) : existing.order_index,
                is_active !== undefined ? (is_active ? 1 : 0) : existing.is_active,
                panel_image_url !== undefined ? panel_image_url : existing.panel_image_url || null,
                req.params.id,
            ]
        );

        const { rows } = await db.query('SELECT * FROM specialties WHERE id = $1', [req.params.id]);
        res.json({ success: true, data: rows[0] });
    } catch (error) {
        console.error('Error updating specialty:', error);
        res.status(500).json({ success: false, error: 'Failed to update specialty' });
    }
};

/**
 * Delete specialty (admin only)
 * DELETE /api/specialties/:id
 */
export const deleteSpecialty = async (req, res) => {
    try {
        const { rows } = await db.query('SELECT * FROM specialties WHERE id = $1', [req.params.id]);
        const existing = rows[0];
        if (!existing) {
            return res.status(404).json({ success: false, error: 'Specialty not found' });
        }

        if (existing.image_url) {
            await removeFile(existing.image_url);
        }

        await db.query('DELETE FROM specialties WHERE id = $1', [req.params.id]);
        res.json({ success: true, message: 'Specialty deleted successfully' });
    } catch (error) {
        console.error('Error deleting specialty:', error);
        res.status(500).json({ success: false, error: 'Failed to delete specialty' });
    }
};

/**
 * Reorder specialties (admin only)
 * PUT /api/specialties/reorder
 */
export const reorderSpecialties = async (req, res) => {
    try {
        const { order } = req.body;
        if (!Array.isArray(order)) {
            return res.status(400).json({ success: false, error: 'order array is required' });
        }

        const client = await db.connect();
        try {
            await client.query('BEGIN');
            for (const { id, order_index } of order) {
                await client.query('UPDATE specialties SET order_index = $1 WHERE id = $2', [
                    order_index,
                    id,
                ]);
            }
            await client.query('COMMIT');
        } catch (txErr) {
            await client.query('ROLLBACK');
            throw txErr;
        } finally {
            client.release();
        }

        const { rows } = await db.query('SELECT * FROM specialties ORDER BY order_index ASC');
        res.json({ success: true, data: rows });
    } catch (error) {
        console.error('Error reordering specialties:', error);
        res.status(500).json({ success: false, error: 'Failed to reorder specialties' });
    }
};
