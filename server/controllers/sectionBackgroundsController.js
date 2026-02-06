import db from '../config/database.js';
import { getFileUrl, deleteFile, moveToCategory } from '../middleware/upload.js';
import sharp from 'sharp';

/**
 * Get all section background images
 * GET /api/section-backgrounds
 */
export const getAllBackgrounds = (req, res) => {
  try {
    const backgrounds = db.prepare(
      'SELECT * FROM section_backgrounds ORDER BY page_key ASC'
    ).all();

    res.json({ success: true, data: backgrounds });
  } catch (error) {
    console.error('Error fetching section backgrounds:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch section backgrounds' });
  }
};

/**
 * Get background image for a specific page
 * GET /api/section-backgrounds/:pageKey
 */
export const getBackground = (req, res) => {
  try {
    const { pageKey } = req.params;

    const background = db.prepare(
      'SELECT * FROM section_backgrounds WHERE page_key = ?'
    ).get(pageKey);

    if (!background) {
      return res.json({ success: true, data: null });
    }

    res.json({ success: true, data: background });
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

    const categoryFolder = `section-backgrounds`;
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

    // Check if background already exists for this page
    const existing = db.prepare(
      'SELECT * FROM section_backgrounds WHERE page_key = ?'
    ).get(pageKey);

    if (existing) {
      // Delete old file
      const oldFilePath = `section-backgrounds/${existing.filename}`;
      deleteFile(oldFilePath);

      // Update existing record
      db.prepare(`
        UPDATE section_backgrounds 
        SET filename = ?, original_name = ?, url = ?, size = ?, mime_type = ?, width = ?, height = ?, updated_at = CURRENT_TIMESTAMP
        WHERE page_key = ?
      `).run(
        file.filename,
        file.originalname,
        url,
        file.size,
        file.mimetype,
        width || null,
        height || null,
        pageKey
      );
    } else {
      // Insert new record
      db.prepare(`
        INSERT INTO section_backgrounds (page_key, filename, original_name, url, size, mime_type, width, height)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        pageKey,
        file.filename,
        file.originalname,
        url,
        file.size,
        file.mimetype,
        width || null,
        height || null
      );
    }

    const background = db.prepare(
      'SELECT * FROM section_backgrounds WHERE page_key = ?'
    ).get(pageKey);

    res.status(201).json({ success: true, data: background });
  } catch (error) {
    console.error('Error uploading section background:', error);
    res.status(500).json({ success: false, error: 'Failed to upload section background' });
  }
};

/**
 * Delete background image for a page section
 * DELETE /api/section-backgrounds/:pageKey
 */
export const deleteBackground = (req, res) => {
  try {
    const { pageKey } = req.params;

    const existing = db.prepare(
      'SELECT * FROM section_backgrounds WHERE page_key = ?'
    ).get(pageKey);

    if (!existing) {
      return res.status(404).json({ success: false, error: 'Background not found' });
    }

    // Delete file from disk
    const filePath = `section-backgrounds/${existing.filename}`;
    deleteFile(filePath);

    db.prepare('DELETE FROM section_backgrounds WHERE page_key = ?').run(pageKey);
    res.json({ success: true, message: 'Background deleted successfully' });
  } catch (error) {
    console.error('Error deleting section background:', error);
    res.status(500).json({ success: false, error: 'Failed to delete section background' });
  }
};
