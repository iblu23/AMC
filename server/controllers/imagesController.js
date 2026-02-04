import db from '../config/database.js';
import { getFileUrl, deleteFile, moveToCategory } from '../middleware/upload.js';
import sharp from 'sharp';

/**
 * Get all images
 * GET /api/images
 */
export const getAllImages = (req, res) => {
    try {
        const { category, page = 1, limit = 20 } = req.query;
        const offset = (page - 1) * limit;

        let whereClause = '';
        const params = [];

        if (category) {
            whereClause = 'WHERE category = ?';
            params.push(category);
        }

        const total = db.prepare(`SELECT COUNT(*) as count FROM images ${whereClause}`).get(...params).count;

        const images = db.prepare(`
      SELECT * FROM images ${whereClause}
      ORDER BY created_at DESC
      LIMIT ? OFFSET ?
    `).all(...params, parseInt(limit), offset);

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
export const getCategories = (req, res) => {
    try {
        const categories = db.prepare(`
      SELECT category, COUNT(*) as count 
      FROM images 
      WHERE category IS NOT NULL 
      GROUP BY category
    `).all();
        res.json({ success: true, data: categories });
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

        const result = db.prepare(`
      INSERT INTO images (filename, original_name, url, alt_text, category, size, mime_type, width, height)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
            req.file.filename,
            req.file.originalname,
            url,
            alt_text || null,
            categoryFolder,
            req.file.size,
            req.file.mimetype,
            width || null,
            height || null
        );

        const newImage = db.prepare('SELECT * FROM images WHERE id = ?').get(result.lastInsertRowid);
        res.status(201).json({ success: true, data: newImage });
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

            const result = db.prepare(`
        INSERT INTO images (filename, original_name, url, alt_text, category, size, mime_type, width, height)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
                file.filename,
                file.originalname,
                url,
                alt_text || null,
                categoryFolder,
                file.size,
                file.mimetype,
                width || null,
                height || null
            );

            const newImage = db.prepare('SELECT * FROM images WHERE id = ?').get(result.lastInsertRowid);
            uploadedImages.push(newImage);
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
export const updateImage = (req, res) => {
    try {
        const existing = db.prepare('SELECT * FROM images WHERE id = ?').get(req.params.id);
        if (!existing) {
            return res.status(404).json({ success: false, error: 'Image not found' });
        }

        const { alt_text, category } = req.body;

        db.prepare(`
      UPDATE images SET alt_text = ?, category = ? WHERE id = ?
    `).run(
            alt_text !== undefined ? alt_text : existing.alt_text,
            category !== undefined ? category : existing.category,
            req.params.id
        );

        const updated = db.prepare('SELECT * FROM images WHERE id = ?').get(req.params.id);
        res.json({ success: true, data: updated });
    } catch (error) {
        console.error('Error updating image:', error);
        res.status(500).json({ success: false, error: 'Failed to update image' });
    }
};

/**
 * Delete image (admin only)
 * DELETE /api/images/:id
 */
export const deleteImage = (req, res) => {
    try {
        const existing = db.prepare('SELECT * FROM images WHERE id = ?').get(req.params.id);
        if (!existing) {
            return res.status(404).json({ success: false, error: 'Image not found' });
        }

        // Delete file from disk
        const filePath = `${existing.category}/${existing.filename}`;
        deleteFile(filePath);

        db.prepare('DELETE FROM images WHERE id = ?').run(req.params.id);
        res.json({ success: true, message: 'Image deleted successfully' });
    } catch (error) {
        console.error('Error deleting image:', error);
        res.status(500).json({ success: false, error: 'Failed to delete image' });
    }
};
