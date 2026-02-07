import db from '../config/database.js';
import { getFileUrl, deleteFile, moveToCategory } from '../middleware/upload.js';
import sharp from 'sharp';

/**
 * Get all images
 * GET /api/images
 */
export const getAllImages = async (req, res) => {
    try {
        const { category, page = 1, limit = 20 } = req.query;
        const offset = (page - 1) * limit;

        let whereClause = '';
        const params = [];
        let paramIdx = 1;

        if (category) {
            whereClause = `WHERE category = $${paramIdx++}`;
            params.push(category);
        }

        const totalResult = await db.query(`SELECT COUNT(*) as count FROM images ${whereClause}`, params);
        const total = parseInt(totalResult.rows[0].count);

        const { rows: images } = await db.query(`
      SELECT * FROM images ${whereClause}
      ORDER BY created_at DESC
      LIMIT $${paramIdx++} OFFSET $${paramIdx++}
    `, [...params, parseInt(limit), offset]);

        res.json({
            success: true,
            data: images,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                totalPages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        console.error('Error fetching images:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch images' });
    }
};

/**
 * Get all image categories
 * GET /api/images/categories
 */
export const getCategories = async (req, res) => {
    try {
        const { rows } = await db.query(`
      SELECT category, COUNT(*) as count 
      FROM images 
      WHERE category IS NOT NULL 
      GROUP BY category
    `);
        res.json({ success: true, data: rows });
    } catch (error) {
        console.error('Error fetching categories:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch categories' });
    }
};

/**
 * Upload single image (admin only)
 * POST /api/images/upload
 */
export const uploadImage = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ success: false, error: 'No image file provided' });
        }

        const { category, alt_text } = req.body;
        const categoryFolder = category || 'gallery';

        // Move file from temp to category folder
        moveToCategory(req.file.filename, categoryFolder);

        // Get image dimensions from the new location
        let width, height;
        try {
            const metadata = await sharp(req.file.path.replace('/temp/', `/${categoryFolder}/`)).metadata();
            width = metadata.width;
            height = metadata.height;
        } catch (e) {
            console.warn('Could not read image metadata:', e.message);
        }

        const url = getFileUrl(req.file.filename, categoryFolder);

        const { rows } = await db.query(`
      INSERT INTO images (filename, original_name, url, alt_text, category, size, mime_type, width, height)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *
    `, [
            req.file.filename,
            req.file.originalname,
            url,
            alt_text || null,
            categoryFolder,
            req.file.size,
            req.file.mimetype,
            width || null,
            height || null
        ]);

        res.status(201).json({ success: true, data: rows[0] });
    } catch (error) {
        console.error('Error uploading image:', error);
        res.status(500).json({ success: false, error: 'Failed to upload image' });
    }
};

/**
 * Upload multiple images (admin only)
 * POST /api/images/upload-multiple
 */
export const uploadMultipleImages = async (req, res) => {
    try {
        if (!req.files || req.files.length === 0) {
            return res.status(400).json({ success: false, error: 'No image files provided' });
        }

        const { category, alt_text } = req.body;
        const categoryFolder = category || 'gallery';
        const uploadedImages = [];

        for (const file of req.files) {
            // Move file from temp to category folder
            moveToCategory(file.filename, categoryFolder);

            let width, height;
            try {
                const metadata = await sharp(file.path.replace('/temp/', `/${categoryFolder}/`)).metadata();
                width = metadata.width;
                height = metadata.height;
            } catch (e) {
                console.warn('Could not read image metadata:', e.message);
            }

            const url = getFileUrl(file.filename, categoryFolder);

            const { rows } = await db.query(`
        INSERT INTO images (filename, original_name, url, alt_text, category, size, mime_type, width, height)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *
      `, [
                file.filename,
                file.originalname,
                url,
                alt_text || null,
                categoryFolder,
                file.size,
                file.mimetype,
                width || null,
                height || null
            ]);

            uploadedImages.push(rows[0]);
        }

        res.status(201).json({ success: true, data: uploadedImages, count: uploadedImages.length });
    } catch (error) {
        console.error('Error uploading images:', error);
        res.status(500).json({ success: false, error: 'Failed to upload images' });
    }
};

/**
 * Update image metadata (admin only)
 * PUT /api/images/:id
 */
export const updateImage = async (req, res) => {
    try {
        const { rows: existingRows } = await db.query('SELECT * FROM images WHERE id = $1', [req.params.id]);
        const existing = existingRows[0];
        if (!existing) {
            return res.status(404).json({ success: false, error: 'Image not found' });
        }

        const { alt_text, category } = req.body;

        await db.query(`
      UPDATE images SET alt_text = $1, category = $2 WHERE id = $3
    `, [
            alt_text !== undefined ? alt_text : existing.alt_text,
            category !== undefined ? category : existing.category,
            req.params.id
        ]);

        const { rows } = await db.query('SELECT * FROM images WHERE id = $1', [req.params.id]);
        res.json({ success: true, data: rows[0] });
    } catch (error) {
        console.error('Error updating image:', error);
        res.status(500).json({ success: false, error: 'Failed to update image' });
    }
};

/**
 * Delete image (admin only)
 * DELETE /api/images/:id
 */
export const deleteImage = async (req, res) => {
    try {
        const { rows } = await db.query('SELECT * FROM images WHERE id = $1', [req.params.id]);
        const existing = rows[0];
        if (!existing) {
            return res.status(404).json({ success: false, error: 'Image not found' });
        }

        // Delete file from disk
        const filePath = `${existing.category}/${existing.filename}`;
        deleteFile(filePath);

        await db.query('DELETE FROM images WHERE id = $1', [req.params.id]);
        res.json({ success: true, message: 'Image deleted successfully' });
    } catch (error) {
        console.error('Error deleting image:', error);
        res.status(500).json({ success: false, error: 'Failed to delete image' });
    }
};
