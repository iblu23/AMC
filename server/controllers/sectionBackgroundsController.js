import db from '../config/database.js';
import { persistFile, removeFile, getImageMetadata } from '../middleware/upload.js';

/**
 * Get all section background images
 * GET /api/section-backgrounds
 */
export const getAllBackgrounds = async (req, res) => {
    try {
        const { rows } = await db.query('SELECT * FROM section_backgrounds ORDER BY page_key ASC');
        res.json({ success: true, data: rows });
    } catch (error) {
        console.error('Error fetching section backgrounds:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch section backgrounds' });
    }
};

/**
 * Get background image for a specific page
 * GET /api/section-backgrounds/:pageKey
 */
export const getBackground = async (req, res) => {
    try {
        const { pageKey } = req.params;
        const { rows } = await db.query('SELECT * FROM section_backgrounds WHERE page_key = $1', [
            pageKey,
        ]);

        if (!rows[0]) {
            return res.json({ success: true, data: null });
        }

        res.json({ success: true, data: rows[0] });
    } catch (error) {
        console.error('Error fetching section background:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch section background' });
    }
};

/**
 * Upload/replace background image for a page section
 * POST /api/section-backgrounds/:pageKey
 */
export const uploadBackground = async (req, res) => {
    try {
        const { pageKey } = req.params;
        const file = req.file;

        if (!file) {
            return res.status(400).json({ success: false, error: 'No image file provided' });
        }

        const categoryFolder = 'section-backgrounds';
        const { url, filename } = await persistFile(file, categoryFolder);
        const { width, height } = await getImageMetadata(file);

        // Check if background already exists for this page
        const { rows: existingRows } = await db.query(
            'SELECT * FROM section_backgrounds WHERE page_key = $1',
            [pageKey]
        );

        if (existingRows[0]) {
            // Delete old file from storage
            await removeFile(existingRows[0].url);

            // Update existing record
            await db.query(
                `
        UPDATE section_backgrounds 
        SET filename = $1, original_name = $2, url = $3, size = $4, mime_type = $5, width = $6, height = $7, updated_at = CURRENT_TIMESTAMP
        WHERE page_key = $8
      `,
                [
                    filename,
                    file.originalname,
                    url,
                    file.size,
                    file.mimetype,
                    width || null,
                    height || null,
                    pageKey,
                ]
            );
        } else {
            // Insert new record
            await db.query(
                `
        INSERT INTO section_backgrounds (page_key, filename, original_name, url, size, mime_type, width, height)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      `,
                [
                    pageKey,
                    filename,
                    file.originalname,
                    url,
                    file.size,
                    file.mimetype,
                    width || null,
                    height || null,
                ]
            );
        }

        const { rows } = await db.query('SELECT * FROM section_backgrounds WHERE page_key = $1', [
            pageKey,
        ]);
        res.status(201).json({ success: true, data: rows[0] });
    } catch (error) {
        console.error('Error uploading section background:', error);
        res.status(500).json({ success: false, error: 'Failed to upload section background' });
    }
};

/**
 * Delete background image for a page section
 * DELETE /api/section-backgrounds/:pageKey
 */
export const deleteBackground = async (req, res) => {
    try {
        const { pageKey } = req.params;
        const { rows } = await db.query('SELECT * FROM section_backgrounds WHERE page_key = $1', [
            pageKey,
        ]);

        if (!rows[0]) {
            return res.status(404).json({ success: false, error: 'Background not found' });
        }

        // Delete file from storage
        await removeFile(rows[0].url);

        await db.query('DELETE FROM section_backgrounds WHERE page_key = $1', [pageKey]);
        res.json({ success: true, message: 'Background deleted successfully' });
    } catch (error) {
        console.error('Error deleting section background:', error);
        res.status(500).json({ success: false, error: 'Failed to delete section background' });
    }
};
