import db from '../config/database.js';
import { persistFile, removeFile, getImageMetadata } from '../middleware/upload.js';

/**
 * Get all gallery sections with photo counts
 * GET /api/gallery-sections
 */
export const getAllSections = async (req, res) => {
    try {
        const { rows } = await db.query(`
      SELECT gs.*, 
        (SELECT COUNT(*) FROM gallery_section_photos gsp WHERE gsp.section_key = gs.section_key) as photo_count
      FROM gallery_sections gs
      ORDER BY gs.order_index ASC
    `);

        res.json({ success: true, data: rows });
    } catch (error) {
        console.error('Error fetching gallery sections:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch gallery sections' });
    }
};

/**
 * Get a single section with all its photos
 * GET /api/gallery-sections/:sectionKey
 */
export const getSection = async (req, res) => {
    try {
        const { sectionKey } = req.params;

        const { rows: sectionRows } = await db.query(
            'SELECT * FROM gallery_sections WHERE section_key = $1',
            [sectionKey]
        );
        if (!sectionRows[0]) {
            return res.status(404).json({ success: false, error: 'Section not found' });
        }

        const { rows: photos } = await db.query(
            'SELECT * FROM gallery_section_photos WHERE section_key = $1 ORDER BY order_index ASC, created_at DESC',
            [sectionKey]
        );

        res.json({ success: true, data: { ...sectionRows[0], photos } });
    } catch (error) {
        console.error('Error fetching gallery section:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch gallery section' });
    }
};

/**
 * Get photos for a specific section
 * GET /api/gallery-sections/:sectionKey/photos
 */
export const getSectionPhotos = async (req, res) => {
    try {
        const { sectionKey } = req.params;

        const { rows: sectionRows } = await db.query(
            'SELECT * FROM gallery_sections WHERE section_key = $1',
            [sectionKey]
        );
        if (!sectionRows[0]) {
            return res.status(404).json({ success: false, error: 'Section not found' });
        }

        const { rows: photos } = await db.query(
            'SELECT * FROM gallery_section_photos WHERE section_key = $1 ORDER BY order_index ASC, created_at DESC',
            [sectionKey]
        );

        res.json({ success: true, data: photos });
    } catch (error) {
        console.error('Error fetching section photos:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch section photos' });
    }
};

/**
 * Get photos for all active sections in a single batch
 * GET /api/gallery-sections/photos/all
 */
export const getAllSectionPhotos = async (req, res) => {
    try {
        const { rows } = await db.query(
            `
      SELECT gsp.*
      FROM gallery_section_photos gsp
      JOIN gallery_sections gs ON gs.section_key = gsp.section_key
      WHERE gs.is_active = 1
      ORDER BY gs.order_index ASC, gsp.order_index ASC, gsp.created_at DESC
      `
        );

        res.json({ success: true, data: rows });
    } catch (error) {
        console.error('Error fetching all gallery section photos:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch gallery photos' });
    }
};

/**
 * Upload photo(s) to a gallery section
 * POST /api/gallery-sections/:sectionKey/photos
 */
export const uploadSectionPhotos = async (req, res) => {
    try {
        const { sectionKey } = req.params;

        const { rows: sectionRows } = await db.query(
            'SELECT * FROM gallery_sections WHERE section_key = $1',
            [sectionKey]
        );
        if (!sectionRows[0]) {
            return res.status(404).json({ success: false, error: 'Section not found' });
        }

        const files = req.files || (req.file ? [req.file] : []);
        if (files.length === 0) {
            return res.status(400).json({ success: false, error: 'No image files provided' });
        }

        const { alt_text } = req.body;
        const categoryFolder = `gallery-sections/${sectionKey}`;
        const uploadedPhotos = [];

        // Get current max order_index
        const { rows: maxRows } = await db.query(
            'SELECT COALESCE(MAX(order_index), -1) as max_order FROM gallery_section_photos WHERE section_key = $1',
            [sectionKey]
        );
        const maxOrder = maxRows[0].max_order;

        for (let i = 0; i < files.length; i++) {
            const file = files[i];
            const { url, filename } = await persistFile(file, categoryFolder);
            const { width, height } = await getImageMetadata(file);

            const { rows } = await db.query(
                `
        INSERT INTO gallery_section_photos (section_key, filename, original_name, url, alt_text, order_index, size, mime_type, width, height)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING *
      `,
                [
                    sectionKey,
                    filename,
                    file.originalname,
                    url,
                    alt_text || null,
                    maxOrder + 1 + i,
                    file.size,
                    file.mimetype,
                    width || null,
                    height || null,
                ]
            );

            uploadedPhotos.push(rows[0]);
        }

        res.status(201).json({ success: true, data: uploadedPhotos, count: uploadedPhotos.length });
    } catch (error) {
        console.error('Error uploading section photos:', error);
        res.status(500).json({ success: false, error: 'Failed to upload section photos' });
    }
};

/**
 * Update a photo's metadata (alt_text, order_index)
 * PUT /api/gallery-sections/:sectionKey/photos/:photoId
 */
export const updateSectionPhoto = async (req, res) => {
    try {
        const { sectionKey, photoId } = req.params;
        const { alt_text, order_index } = req.body;

        const { rows: existingRows } = await db.query(
            'SELECT * FROM gallery_section_photos WHERE id = $1 AND section_key = $2',
            [photoId, sectionKey]
        );

        if (!existingRows[0]) {
            return res.status(404).json({ success: false, error: 'Photo not found' });
        }
        const existing = existingRows[0];

        await db.query(
            `
      UPDATE gallery_section_photos SET alt_text = $1, order_index = $2 WHERE id = $3
    `,
            [
                alt_text !== undefined ? alt_text : existing.alt_text,
                order_index !== undefined ? order_index : existing.order_index,
                photoId,
            ]
        );

        const { rows } = await db.query('SELECT * FROM gallery_section_photos WHERE id = $1', [
            photoId,
        ]);
        res.json({ success: true, data: rows[0] });
    } catch (error) {
        console.error('Error updating section photo:', error);
        res.status(500).json({ success: false, error: 'Failed to update section photo' });
    }
};

/**
 * Delete a photo from a gallery section
 * DELETE /api/gallery-sections/:sectionKey/photos/:photoId
 */
export const deleteSectionPhoto = async (req, res) => {
    try {
        const { sectionKey, photoId } = req.params;

        const { rows } = await db.query(
            'SELECT * FROM gallery_section_photos WHERE id = $1 AND section_key = $2',
            [photoId, sectionKey]
        );

        if (!rows[0]) {
            return res.status(404).json({ success: false, error: 'Photo not found' });
        }

        // Delete file from storage
        await removeFile(rows[0].url);

        await db.query('DELETE FROM gallery_section_photos WHERE id = $1', [photoId]);
        res.json({ success: true, message: 'Photo deleted successfully' });
    } catch (error) {
        console.error('Error deleting section photo:', error);
        res.status(500).json({ success: false, error: 'Failed to delete section photo' });
    }
};

/**
 * Reorder photos within a section
 * PATCH /api/gallery-sections/:sectionKey/photos/reorder
 */
export const reorderSectionPhotos = async (req, res) => {
    try {
        const { sectionKey } = req.params;
        const { photo_ids } = req.body;

        if (!Array.isArray(photo_ids)) {
            return res.status(400).json({ success: false, error: 'photo_ids must be an array' });
        }

        const client = await db.connect();
        try {
            await client.query('BEGIN');
            for (let index = 0; index < photo_ids.length; index++) {
                await client.query(
                    'UPDATE gallery_section_photos SET order_index = $1 WHERE id = $2 AND section_key = $3',
                    [index, photo_ids[index], sectionKey]
                );
            }
            await client.query('COMMIT');
        } catch (txErr) {
            await client.query('ROLLBACK');
            throw txErr;
        } finally {
            client.release();
        }

        const { rows: photos } = await db.query(
            'SELECT * FROM gallery_section_photos WHERE section_key = $1 ORDER BY order_index ASC',
            [sectionKey]
        );

        res.json({ success: true, data: photos });
    } catch (error) {
        console.error('Error reordering section photos:', error);
        res.status(500).json({ success: false, error: 'Failed to reorder section photos' });
    }
};

/**
 * Create a new gallery section
 * POST /api/gallery-sections
 */
export const createSection = async (req, res) => {
    try {
        const { section_key, title, description, order_index = 0 } = req.body;

        if (!section_key || !title) {
            return res
                .status(400)
                .json({ success: false, error: 'section_key and title are required' });
        }

        // Check if section already exists
        const { rows: existingRows } = await db.query(
            'SELECT * FROM gallery_sections WHERE section_key = $1',
            [section_key]
        );
        if (existingRows[0]) {
            return res.status(409).json({ success: false, error: 'Section already exists' });
        }

        const { rows } = await db.query(
            `
      INSERT INTO gallery_sections (section_key, title, description, order_index, is_active)
      VALUES ($1, $2, $3, $4, 1) RETURNING *
    `,
            [section_key, title, description, order_index]
        );

        res.status(201).json({ success: true, data: rows[0] });
    } catch (error) {
        console.error('Error creating section:', error);
        res.status(500).json({ success: false, error: 'Failed to create section' });
    }
};

/**
 * Update section metadata (title, description)
 * PUT /api/gallery-sections/:sectionKey
 */
export const updateSection = async (req, res) => {
    try {
        const { sectionKey } = req.params;
        const { title, description, is_active } = req.body;

        const { rows: existingRows } = await db.query(
            'SELECT * FROM gallery_sections WHERE section_key = $1',
            [sectionKey]
        );
        const existing = existingRows[0];
        if (!existing) {
            return res.status(404).json({ success: false, error: 'Section not found' });
        }

        await db.query(
            `
      UPDATE gallery_sections 
      SET title = $1, description = $2, is_active = $3, updated_at = CURRENT_TIMESTAMP 
      WHERE section_key = $4
    `,
            [
                title !== undefined ? title : existing.title,
                description !== undefined ? description : existing.description,
                is_active !== undefined ? (is_active ? 1 : 0) : existing.is_active,
                sectionKey,
            ]
        );

        const { rows } = await db.query('SELECT * FROM gallery_sections WHERE section_key = $1', [
            sectionKey,
        ]);
        res.json({ success: true, data: rows[0] });
    } catch (error) {
        console.error('Error updating section:', error);
        res.status(500).json({ success: false, error: 'Failed to update section' });
    }
};
