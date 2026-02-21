import db from '../config/database.js';
import { persistFile, removeFile } from '../middleware/upload.js';

/**
 * Profiles Media Controller
 * Manages isolated photo storage for staff, procedures, news, etc.
 * Photos are stored in profiles_media table, NOT linked to galleries.
 *
 * media_type: 'profile' = single profile/headshot photo
 *             'desc'    = description/demo photos (multiple)
 */

/**
 * GET /api/profiles-media/:entityType/:entityId
 * Returns all media for an entity, grouped by type
 */
export const getMedia = async (req, res) => {
    try {
        const { entityType, entityId } = req.params;

        const { rows } = await db.query(
            'SELECT * FROM profiles_media WHERE entity_type = $1 AND entity_id = $2 ORDER BY media_type, order_index',
            [entityType, entityId]
        );

        const profile = rows.filter((r) => r.media_type === 'profile');
        const desc = rows.filter((r) => r.media_type === 'desc');

        res.json({
            success: true,
            data: {
                profile: profile[0] || null,
                descPhotos: desc,
            },
        });
    } catch (error) {
        console.error('Error fetching profiles media:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch media' });
    }
};

/**
 * POST /api/profiles-media/:entityType/:entityId/profile
 * Upload a single profile photo (replaces existing)
 * Expects multipart form with field 'image'
 */
export const uploadProfilePhoto = async (req, res) => {
    try {
        const { entityType, entityId } = req.params;

        if (!req.file) {
            return res.status(400).json({ success: false, error: 'No image file provided' });
        }

        // Persist file to Vercel Blob or local storage
        const url = await persistFile(req.file, `profiles/${entityType}/${entityId}`);

        // Remove existing profile photo
        const { rows: existing } = await db.query(
            "SELECT * FROM profiles_media WHERE entity_type = $1 AND entity_id = $2 AND media_type = 'profile'",
            [entityType, entityId]
        );

        if (existing[0]) {
            await removeFile(existing[0].url);
            await db.query(
                "UPDATE profiles_media SET url = $1, alt_text = $2 WHERE entity_type = $3 AND entity_id = $4 AND media_type = 'profile'",
                [url, req.body.alt_text || '', entityType, entityId]
            );
        } else {
            await db.query(
                "INSERT INTO profiles_media (entity_type, entity_id, media_type, url, alt_text) VALUES ($1, $2, 'profile', $3, $4)",
                [entityType, entityId, url, req.body.alt_text || '']
            );
        }

        const { rows } = await db.query(
            "SELECT * FROM profiles_media WHERE entity_type = $1 AND entity_id = $2 AND media_type = 'profile'",
            [entityType, entityId]
        );

        res.json({ success: true, data: rows[0] });
    } catch (error) {
        console.error('Error uploading profile photo:', error);
        res.status(500).json({ success: false, error: 'Failed to upload profile photo' });
    }
};

/**
 * POST /api/profiles-media/:entityType/:entityId/desc
 * Upload description/demo photos (multiple, appends to existing)
 * Expects multipart form with field 'images' (multiple)
 */
export const uploadDescPhotos = async (req, res) => {
    try {
        const { entityType, entityId } = req.params;

        if (!req.files || req.files.length === 0) {
            return res.status(400).json({ success: false, error: 'No image files provided' });
        }

        // Get current max order_index
        const { rows: maxRows } = await db.query(
            "SELECT COALESCE(MAX(order_index), -1) as max_idx FROM profiles_media WHERE entity_type = $1 AND entity_id = $2 AND media_type = 'desc'",
            [entityType, entityId]
        );
        let orderIdx = (maxRows[0]?.max_idx ?? -1) + 1;

        const uploaded = [];

        for (const file of req.files) {
            const url = await persistFile(file, `profiles/${entityType}/${entityId}/desc`);

            const { rows } = await db.query(
                "INSERT INTO profiles_media (entity_type, entity_id, media_type, url, alt_text, order_index) VALUES ($1, $2, 'desc', $3, $4, $5) RETURNING *",
                [entityType, entityId, url, req.body.alt_text || '', orderIdx++]
            );

            uploaded.push(rows[0]);
        }

        res.json({ success: true, data: uploaded });
    } catch (error) {
        console.error('Error uploading desc photos:', error);
        res.status(500).json({ success: false, error: 'Failed to upload description photos' });
    }
};

/**
 * DELETE /api/profiles-media/:id
 * Delete a single media item
 */
export const deleteMedia = async (req, res) => {
    try {
        const { id } = req.params;

        const { rows } = await db.query('SELECT * FROM profiles_media WHERE id = $1', [id]);
        if (!rows[0]) {
            return res.status(404).json({ success: false, error: 'Media not found' });
        }

        await removeFile(rows[0].url);
        await db.query('DELETE FROM profiles_media WHERE id = $1', [id]);

        res.json({ success: true, message: 'Media deleted' });
    } catch (error) {
        console.error('Error deleting media:', error);
        res.status(500).json({ success: false, error: 'Failed to delete media' });
    }
};

/**
 * PATCH /api/profiles-media/:id
 * Update media metadata (alt_text, order_index)
 */
export const updateMedia = async (req, res) => {
    try {
        const { id } = req.params;
        const { alt_text, order_index } = req.body;

        const updates = [];
        const params = [];
        let paramIdx = 1;

        if (alt_text !== undefined) {
            updates.push(`alt_text = $${paramIdx++}`);
            params.push(alt_text);
        }
        if (order_index !== undefined) {
            updates.push(`order_index = $${paramIdx++}`);
            params.push(order_index);
        }

        if (updates.length === 0) {
            return res.status(400).json({ success: false, error: 'No fields to update' });
        }

        params.push(id);
        const { rows } = await db.query(
            `UPDATE profiles_media SET ${updates.join(', ')} WHERE id = $${paramIdx} RETURNING *`,
            params
        );

        if (!rows[0]) {
            return res.status(404).json({ success: false, error: 'Media not found' });
        }

        res.json({ success: true, data: rows[0] });
    } catch (error) {
        console.error('Error updating media:', error);
        res.status(500).json({ success: false, error: 'Failed to update media' });
    }
};

/**
 * PATCH /api/profiles-media/:entityType/:entityId/reorder
 * Reorder description photos
 * Body: { ids: [3, 1, 2] }
 */
export const reorderDescPhotos = async (req, res) => {
    try {
        const { entityType, entityId } = req.params;
        const { ids } = req.body;

        if (!Array.isArray(ids) || ids.length === 0) {
            return res.status(400).json({ success: false, error: 'ids array is required' });
        }

        for (let i = 0; i < ids.length; i++) {
            await db.query(
                "UPDATE profiles_media SET order_index = $1 WHERE id = $2 AND entity_type = $3 AND entity_id = $4 AND media_type = 'desc'",
                [i, ids[i], entityType, entityId]
            );
        }

        const { rows } = await db.query(
            "SELECT * FROM profiles_media WHERE entity_type = $1 AND entity_id = $2 AND media_type = 'desc' ORDER BY order_index",
            [entityType, entityId]
        );

        res.json({ success: true, data: rows });
    } catch (error) {
        console.error('Error reordering media:', error);
        res.status(500).json({ success: false, error: 'Failed to reorder media' });
    }
};
