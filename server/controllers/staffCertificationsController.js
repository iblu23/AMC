import db from '../config/database.js';
import { persistFile, removeFile } from '../middleware/upload.js';

/**
 * Get all certification photos for a staff member (flat structure, no certification groups)
 * GET /api/staff/:staffId/certifications/photos
 */
export const getStaffCertificationPhotos = async (req, res) => {
    try {
        const { staffId } = req.params;

        const { rows } = await db.query(
            `SELECT id, filename, original_name, url, alt_text, order_index, size, mime_type, width, height, created_at
             FROM certification_photos 
             WHERE staff_id = $1 
             ORDER BY order_index ASC, created_at ASC`,
            [staffId]
        );

        res.json({ success: true, data: rows });
    } catch (error) {
        console.error('Error fetching certification photos:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch certification photos' });
    }
};

/**
 * Upload certification photos (flat structure - no certification metadata needed)
 * POST /api/staff/:staffId/certifications/photos
 */
export const uploadStaffCertificationPhotos = async (req, res) => {
    try {
        const { staffId } = req.params;

        if (!req.files || req.files.length === 0) {
            return res.status(400).json({ success: false, error: 'No photos uploaded' });
        }

        // Get current max order_index
        const { rows: orderRows } = await db.query(
            'SELECT COALESCE(MAX(order_index), -1) as max_order FROM certification_photos WHERE staff_id = $1',
            [staffId]
        );
        let nextOrder = orderRows[0].max_order + 1;

        const uploaded = [];

        for (const file of req.files) {
            // Persist file to storage
            const fileData = await persistFile(file, 'certifications');

            // Get image dimensions
            let width = null;
            let height = null;
            try {
                const { default: sharp } = await import('sharp');
                const metadata = await sharp(file.buffer || file.path).metadata();
                width = metadata.width || null;
                height = metadata.height || null;
            } catch (e) {
                console.warn('Could not read image metadata:', e.message);
            }

            // Save to database with staff_id directly (no certification_id)
            const { rows } = await db.query(
                `INSERT INTO certification_photos 
                (staff_id, filename, original_name, url, alt_text, order_index, size, mime_type, width, height)
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING *`,
                [
                    staffId,
                    fileData.filename,
                    file.originalname,
                    fileData.url,
                    req.body.alt_text || null,
                    nextOrder++,
                    file.size,
                    file.mimetype,
                    width,
                    height,
                ]
            );

            uploaded.push(rows[0]);
        }

        res.status(201).json({ success: true, data: uploaded });
    } catch (error) {
        console.error('Error uploading certification photos:', error);
        res.status(500).json({ success: false, error: 'Failed to upload photos' });
    }
};

/**
 * Delete a certification photo
 * DELETE /api/staff/:staffId/certifications/photos/:photoId
 */
export const deleteStaffCertificationPhoto = async (req, res) => {
    try {
        const { staffId, photoId } = req.params;

        // Get photo to find file URL
        const { rows: photoRows } = await db.query(
            'SELECT * FROM certification_photos WHERE id = $1 AND staff_id = $2',
            [photoId, staffId]
        );

        if (!photoRows[0]) {
            return res.status(404).json({ success: false, error: 'Photo not found' });
        }

        // Delete file from storage
        await removeFile(photoRows[0].url);

        // Delete from database
        await db.query('DELETE FROM certification_photos WHERE id = $1', [photoId]);

        res.json({ success: true, message: 'Photo deleted successfully' });
    } catch (error) {
        console.error('Error deleting certification photo:', error);
        res.status(500).json({ success: false, error: 'Failed to delete photo' });
    }
};

// Legacy exports - keeping for backwards compatibility
export const getStaffCertifications = getStaffCertificationPhotos;
export const getCertificationById = async (req, res) => {
    res.status(410).json({ success: false, error: 'Deprecated. Use /photos endpoint.' });
};
export const createCertification = async (req, res) => {
    res.status(410).json({ success: false, error: 'Deprecated. Upload photos directly.' });
};
export const updateCertification = async (req, res) => {
    res.status(410).json({ success: false, error: 'Deprecated.' });
};
export const deleteCertification = async (req, res) => {
    // Clear all photos for this staff member
    try {
        const { staffId } = req.params;
        const { rows: photos } = await db.query(
            'SELECT url FROM certification_photos WHERE staff_id = $1',
            [staffId]
        );
        for (const photo of photos) {
            await removeFile(photo.url);
        }
        await db.query('DELETE FROM certification_photos WHERE staff_id = $1', [staffId]);
        res.json({ success: true, message: 'All certification photos deleted' });
    } catch (error) {
        console.error('Error deleting all photos:', error);
        res.status(500).json({ success: false, error: 'Failed to delete photos' });
    }
};
export const uploadCertificationPhoto = async (req, res) => {
    req.files = req.file ? [req.file] : [];
    return uploadStaffCertificationPhotos(req, res);
};
export const deleteCertificationPhoto = deleteStaffCertificationPhoto;
export const reorderCertificationPhotos = async (req, res) => {
    try {
        const { staffId } = req.params;
        const { order } = req.body;
        if (!Array.isArray(order)) {
            return res.status(400).json({ success: false, error: 'Order must be an array' });
        }
        for (let i = 0; i < order.length; i++) {
            await db.query(
                'UPDATE certification_photos SET order_index = $1 WHERE id = $2 AND staff_id = $3',
                [i, order[i], staffId]
            );
        }
        res.json({ success: true, message: 'Photos reordered' });
    } catch {
        res.status(500).json({ success: false, error: 'Failed to reorder photos' });
    }
};
export const reorderCertifications = async (req, res) => {
    res.status(410).json({ success: false, error: 'Deprecated.' });
};
