import db from '../config/database.js';
import { persistFile, removeFile } from '../middleware/upload.js';
import { applyTranslationsToRows, applyTranslationsToRow } from './translationsController.js';

/**
 * Get all certifications for a staff member
 * GET /api/staff/:staffId/certifications
 */
export const getStaffCertifications = async (req, res) => {
    try {
        const { staffId } = req.params;
        const { active_only = 'true', lang } = req.query;

        let query = `
            SELECT sc.*, 
                   COALESCE(
                       json_agg(
                           json_build_object(
                               'id', cp.id,
                               'url', cp.url,
                               'alt_text', cp.alt_text,
                               'filename', cp.filename,
                               'order_index', cp.order_index,
                               'size', cp.size,
                               'mime_type', cp.mime_type,
                               'width', cp.width,
                               'height', cp.height
                           ) ORDER BY cp.order_index ASC
                       ) FILTER (WHERE cp.id IS NOT NULL),
                       '[]'
                   ) as photos
            FROM staff_certifications sc
            LEFT JOIN certification_photos cp ON sc.id = cp.certification_id
            WHERE sc.staff_id = $1
        `;

        if (active_only === 'true') {
            query += ' AND sc.is_active = 1';
        }

        query += ' GROUP BY sc.id ORDER BY sc.order_index ASC, sc.year DESC';

        const { rows } = await db.query(query, [staffId]);

        // Apply translations for name and institution fields
        const translatedRows = await applyTranslationsToRows(rows, 'staff_certification', lang);

        res.json({ success: true, data: translatedRows });
    } catch (error) {
        console.error('Error fetching staff certifications:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch certifications' });
    }
};

/**
 * Get single certification by ID
 * GET /api/staff/:staffId/certifications/:id
 */
export const getCertificationById = async (req, res) => {
    try {
        const { staffId, id } = req.params;
        const { lang } = req.query;

        const query = `
            SELECT sc.*, 
                   COALESCE(
                       json_agg(
                           json_build_object(
                               'id', cp.id,
                               'url', cp.url,
                               'alt_text', cp.alt_text,
                               'filename', cp.filename,
                               'order_index', cp.order_index,
                               'size', cp.size,
                               'mime_type', cp.mime_type,
                               'width', cp.width,
                               'height', cp.height
                           ) ORDER BY cp.order_index ASC
                       ) FILTER (WHERE cp.id IS NOT NULL),
                       '[]'
                   ) as photos
            FROM staff_certifications sc
            LEFT JOIN certification_photos cp ON sc.id = cp.certification_id
            WHERE sc.id = $1 AND sc.staff_id = $2
            GROUP BY sc.id
        `;

        const { rows } = await db.query(query, [id, staffId]);

        if (!rows[0]) {
            return res.status(404).json({ success: false, error: 'Certification not found' });
        }

        const translatedRow = await applyTranslationsToRow(rows[0], 'staff_certification', lang);

        res.json({ success: true, data: translatedRow });
    } catch (error) {
        console.error('Error fetching certification:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch certification' });
    }
};

/**
 * Create certification (admin only)
 * POST /api/staff/:staffId/certifications
 */
export const createCertification = async (req, res) => {
    try {
        const { staffId } = req.params;
        const { name, institution, year, order_index } = req.body;

        if (!name) {
            return res
                .status(400)
                .json({ success: false, error: 'Certification name is required' });
        }

        // Verify staff exists
        const { rows: staffRows } = await db.query('SELECT id FROM staff WHERE id = $1', [staffId]);
        if (!staffRows[0]) {
            return res.status(404).json({ success: false, error: 'Staff member not found' });
        }

        const { rows } = await db.query(
            `
            INSERT INTO staff_certifications (staff_id, name, institution, year, order_index)
            VALUES ($1, $2, $3, $4, $5) RETURNING *
        `,
            [staffId, name, institution || null, year || null, order_index || 0]
        );

        res.status(201).json({ success: true, data: rows[0] });
    } catch (error) {
        console.error('Error creating certification:', error);
        res.status(500).json({ success: false, error: 'Failed to create certification' });
    }
};

/**
 * Update certification (admin only)
 * PUT /api/staff/:staffId/certifications/:id
 */
export const updateCertification = async (req, res) => {
    try {
        const { staffId, id } = req.params;
        const { name, institution, year, order_index, is_active } = req.body;

        const { rows: existingRows } = await db.query(
            'SELECT * FROM staff_certifications WHERE id = $1 AND staff_id = $2',
            [id, staffId]
        );

        if (!existingRows[0]) {
            return res.status(404).json({ success: false, error: 'Certification not found' });
        }

        const existing = existingRows[0];
        const newIsActive =
            is_active !== undefined
                ? is_active === 'false' || is_active === false
                    ? 0
                    : 1
                : existing.is_active;

        await db.query(
            `
            UPDATE staff_certifications SET 
                name = $1, 
                institution = $2, 
                year = $3, 
                order_index = $4,
                is_active = $5,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $6
        `,
            [
                name !== undefined ? name : existing.name,
                institution !== undefined ? institution : existing.institution,
                year !== undefined ? year : existing.year,
                order_index !== undefined ? order_index : existing.order_index,
                newIsActive,
                id,
            ]
        );

        const { rows } = await db.query('SELECT * FROM staff_certifications WHERE id = $1', [id]);
        res.json({ success: true, data: rows[0] });
    } catch (error) {
        console.error('Error updating certification:', error);
        res.status(500).json({ success: false, error: 'Failed to update certification' });
    }
};

/**
 * Delete certification (admin only)
 * DELETE /api/staff/:staffId/certifications/:id
 */
export const deleteCertification = async (req, res) => {
    try {
        const { staffId, id } = req.params;

        const { rows } = await db.query(
            'SELECT * FROM staff_certifications WHERE id = $1 AND staff_id = $2',
            [id, staffId]
        );

        if (!rows[0]) {
            return res.status(404).json({ success: false, error: 'Certification not found' });
        }

        // Get all photos for this certification
        const { rows: photos } = await db.query(
            'SELECT url FROM certification_photos WHERE certification_id = $1',
            [id]
        );

        // Delete photo files
        for (const photo of photos) {
            await removeFile(photo.url);
        }

        // Delete certification photos (CASCADE will handle this, but being explicit)
        await db.query('DELETE FROM certification_photos WHERE certification_id = $1', [id]);

        // Delete translations
        await db.query(
            'DELETE FROM content_translations WHERE entity_type = $1 AND entity_id = $2',
            ['staff_certification', id]
        );

        // Delete certification
        await db.query('DELETE FROM staff_certifications WHERE id = $1', [id]);

        res.json({ success: true, message: 'Certification deleted successfully' });
    } catch (error) {
        console.error('Error deleting certification:', error);
        res.status(500).json({ success: false, error: 'Failed to delete certification' });
    }
};

/**
 * Upload certification photo (admin only)
 * POST /api/staff/:staffId/certifications/:id/photos
 */
export const uploadCertificationPhoto = async (req, res) => {
    try {
        const { staffId, id } = req.params;
        const { alt_text } = req.body;

        if (!req.file) {
            return res.status(400).json({ success: false, error: 'No file uploaded' });
        }

        // Verify certification exists
        const { rows: certRows } = await db.query(
            'SELECT * FROM staff_certifications WHERE id = $1 AND staff_id = $2',
            [id, staffId]
        );

        if (!certRows[0]) {
            return res.status(404).json({ success: false, error: 'Certification not found' });
        }

        // Get current max order_index
        const { rows: orderRows } = await db.query(
            'SELECT COALESCE(MAX(order_index), -1) as max_order FROM certification_photos WHERE certification_id = $1',
            [id]
        );
        const nextOrder = orderRows[0].max_order + 1;

        // Persist file to storage
        const fileData = await persistFile(req.file, 'certifications');

        // Save to database
        const { rows } = await db.query(
            `
            INSERT INTO certification_photos 
            (certification_id, filename, original_name, url, alt_text, order_index, size, mime_type, width, height)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING *
        `,
            [
                id,
                fileData.filename,
                req.file.originalname,
                fileData.url,
                alt_text || null,
                nextOrder,
                req.file.size,
                req.file.mimetype,
                fileData.width || null,
                fileData.height || null,
            ]
        );

        res.status(201).json({ success: true, data: rows[0] });
    } catch (error) {
        console.error('Error uploading certification photo:', error);
        res.status(500).json({ success: false, error: 'Failed to upload photo' });
    }
};

/**
 * Delete certification photo (admin only)
 * DELETE /api/staff/:staffId/certifications/:id/photos/:photoId
 */
export const deleteCertificationPhoto = async (req, res) => {
    try {
        const { staffId, id, photoId } = req.params;

        // Verify certification exists and belongs to staff
        const { rows: certRows } = await db.query(
            'SELECT * FROM staff_certifications WHERE id = $1 AND staff_id = $2',
            [id, staffId]
        );

        if (!certRows[0]) {
            return res.status(404).json({ success: false, error: 'Certification not found' });
        }

        // Get photo
        const { rows: photoRows } = await db.query(
            'SELECT * FROM certification_photos WHERE id = $1 AND certification_id = $2',
            [photoId, id]
        );

        if (!photoRows[0]) {
            return res.status(404).json({ success: false, error: 'Photo not found' });
        }

        // Delete file
        await removeFile(photoRows[0].url);

        // Delete from database
        await db.query('DELETE FROM certification_photos WHERE id = $1', [photoId]);

        res.json({ success: true, message: 'Photo deleted successfully' });
    } catch (error) {
        console.error('Error deleting certification photo:', error);
        res.status(500).json({ success: false, error: 'Failed to delete photo' });
    }
};

/**
 * Reorder certification photos (admin only)
 * PATCH /api/staff/:staffId/certifications/:id/photos/reorder
 */
export const reorderCertificationPhotos = async (req, res) => {
    try {
        const { staffId, id } = req.params;
        const { order } = req.body;

        if (!Array.isArray(order)) {
            return res.status(400).json({ success: false, error: 'Order must be an array' });
        }

        // Verify certification exists
        const { rows: certRows } = await db.query(
            'SELECT * FROM staff_certifications WHERE id = $1 AND staff_id = $2',
            [id, staffId]
        );

        if (!certRows[0]) {
            return res.status(404).json({ success: false, error: 'Certification not found' });
        }

        // Update order_index for each photo
        for (let i = 0; i < order.length; i++) {
            const photoId = order[i];
            await db.query(
                'UPDATE certification_photos SET order_index = $1 WHERE id = $2 AND certification_id = $3',
                [i, photoId, id]
            );
        }

        res.json({ success: true, message: 'Photos reordered successfully' });
    } catch (error) {
        console.error('Error reordering certification photos:', error);
        res.status(500).json({ success: false, error: 'Failed to reorder photos' });
    }
};

/**
 * Reorder certifications (admin only)
 * PATCH /api/staff/:staffId/certifications/reorder
 */
export const reorderCertifications = async (req, res) => {
    try {
        const { staffId } = req.params;
        const { order } = req.body;

        if (!Array.isArray(order)) {
            return res.status(400).json({ success: false, error: 'Order must be an array' });
        }

        // Update order_index for each certification
        for (let i = 0; i < order.length; i++) {
            const certId = order[i];
            await db.query(
                'UPDATE staff_certifications SET order_index = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 AND staff_id = $3',
                [i, certId, staffId]
            );
        }

        res.json({ success: true, message: 'Certifications reordered successfully' });
    } catch (error) {
        console.error('Error reordering certifications:', error);
        res.status(500).json({ success: false, error: 'Failed to reorder certifications' });
    }
};
