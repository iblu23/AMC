import db from '../config/database.js';
import { getFileUrl, deleteFile, moveToCategory } from '../middleware/upload.js';
import sharp from 'sharp';

/**
 * Get all gallery sections with photo counts
 * GET /api/gallery-sections
 */
export const getAllSections = (req, res) => {
  try {
    const sections = db.prepare(`
      SELECT gs.*, 
        (SELECT COUNT(*) FROM gallery_section_photos gsp WHERE gsp.section_key = gs.section_key) as photo_count
      FROM gallery_sections gs
      ORDER BY gs.order_index ASC
    `).all();

    res.json({ success: true, data: sections });
  } catch (error) {
    console.error('Error fetching gallery sections:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch gallery sections' });
  }
};

/**
 * Get a single section with all its photos
 * GET /api/gallery-sections/:sectionKey
 */
export const getSection = (req, res) => {
  try {
    const { sectionKey } = req.params;

    const section = db.prepare('SELECT * FROM gallery_sections WHERE section_key = ?').get(sectionKey);
    if (!section) {
      return res.status(404).json({ success: false, error: 'Section not found' });
    }

    const photos = db.prepare(
      'SELECT * FROM gallery_section_photos WHERE section_key = ? ORDER BY order_index ASC, created_at DESC'
    ).all(sectionKey);

    res.json({ success: true, data: { ...section, photos } });
  } catch (error) {
    console.error('Error fetching gallery section:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch gallery section' });
  }
};

/**
 * Get photos for a specific section
 * GET /api/gallery-sections/:sectionKey/photos
 */
export const getSectionPhotos = (req, res) => {
  try {
    const { sectionKey } = req.params;

    const section = db.prepare('SELECT * FROM gallery_sections WHERE section_key = ?').get(sectionKey);
    if (!section) {
      return res.status(404).json({ success: false, error: 'Section not found' });
    }

    const photos = db.prepare(
      'SELECT * FROM gallery_section_photos WHERE section_key = ? ORDER BY order_index ASC, created_at DESC'
    ).all(sectionKey);

    res.json({ success: true, data: photos });
  } catch (error) {
    console.error('Error fetching section photos:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch section photos' });
  }
};

/**
 * Upload photo(s) to a gallery section
 * POST /api/gallery-sections/:sectionKey/photos
 */
export const uploadSectionPhotos = async (req, res) => {
  try {
    const { sectionKey } = req.params;

    const section = db.prepare('SELECT * FROM gallery_sections WHERE section_key = ?').get(sectionKey);
    if (!section) {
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
    const maxOrder = db.prepare(
      'SELECT COALESCE(MAX(order_index), -1) as max_order FROM gallery_section_photos WHERE section_key = ?'
    ).get(sectionKey).max_order;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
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
        INSERT INTO gallery_section_photos (section_key, filename, original_name, url, alt_text, order_index, size, mime_type, width, height)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        sectionKey,
        file.filename,
        file.originalname,
        url,
        alt_text || null,
        maxOrder + 1 + i,
        file.size,
        file.mimetype,
        width || null,
        height || null
      );

      const newPhoto = db.prepare('SELECT * FROM gallery_section_photos WHERE id = ?').get(result.lastInsertRowid);
      uploadedPhotos.push(newPhoto);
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
export const updateSectionPhoto = (req, res) => {
  try {
    const { sectionKey, photoId } = req.params;
    const { alt_text, order_index } = req.body;

    const existing = db.prepare(
      'SELECT * FROM gallery_section_photos WHERE id = ? AND section_key = ?'
    ).get(photoId, sectionKey);

    if (!existing) {
      return res.status(404).json({ success: false, error: 'Photo not found' });
    }

    db.prepare(`
      UPDATE gallery_section_photos SET alt_text = ?, order_index = ? WHERE id = ?
    `).run(
      alt_text !== undefined ? alt_text : existing.alt_text,
      order_index !== undefined ? order_index : existing.order_index,
      photoId
    );

    const updated = db.prepare('SELECT * FROM gallery_section_photos WHERE id = ?').get(photoId);
    res.json({ success: true, data: updated });
  } catch (error) {
    console.error('Error updating section photo:', error);
    res.status(500).json({ success: false, error: 'Failed to update section photo' });
  }
};

/**
 * Delete a photo from a gallery section
 * DELETE /api/gallery-sections/:sectionKey/photos/:photoId
 */
export const deleteSectionPhoto = (req, res) => {
  try {
    const { sectionKey, photoId } = req.params;

    const existing = db.prepare(
      'SELECT * FROM gallery_section_photos WHERE id = ? AND section_key = ?'
    ).get(photoId, sectionKey);

    if (!existing) {
      return res.status(404).json({ success: false, error: 'Photo not found' });
    }

    // Delete file from disk
    const filePath = `gallery-sections/${sectionKey}/${existing.filename}`;
    deleteFile(filePath);

    db.prepare('DELETE FROM gallery_section_photos WHERE id = ?').run(photoId);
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
export const reorderSectionPhotos = (req, res) => {
  try {
    const { sectionKey } = req.params;
    const { photo_ids } = req.body;

    if (!Array.isArray(photo_ids)) {
      return res.status(400).json({ success: false, error: 'photo_ids must be an array' });
    }

    const updateStmt = db.prepare(
      'UPDATE gallery_section_photos SET order_index = ? WHERE id = ? AND section_key = ?'
    );

    const reorder = db.transaction(() => {
      photo_ids.forEach((id, index) => {
        updateStmt.run(index, id, sectionKey);
      });
    });

    reorder();

    const photos = db.prepare(
      'SELECT * FROM gallery_section_photos WHERE section_key = ? ORDER BY order_index ASC'
    ).all(sectionKey);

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
export const createSection = (req, res) => {
  try {
    const { section_key, title, description, order_index = 0 } = req.body;

    if (!section_key || !title) {
      return res.status(400).json({ success: false, error: 'section_key and title are required' });
    }

    // Check if section already exists
    const existing = db.prepare('SELECT * FROM gallery_sections WHERE section_key = ?').get(section_key);
    if (existing) {
      return res.status(409).json({ success: false, error: 'Section already exists' });
    }

    const result = db.prepare(`
      INSERT INTO gallery_sections (section_key, title, description, order_index, is_active)
      VALUES (?, ?, ?, ?, 1)
    `).run(section_key, title, description, order_index);

    const newSection = db.prepare('SELECT * FROM gallery_sections WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ success: true, data: newSection });
  } catch (error) {
    console.error('Error creating section:', error);
    res.status(500).json({ success: false, error: 'Failed to create section' });
  }
};

/**
 * Update section metadata (title, description)
 * PUT /api/gallery-sections/:sectionKey
 */
export const updateSection = (req, res) => {
  try {
    const { sectionKey } = req.params;
    const { title, description, is_active } = req.body;

    const existing = db.prepare('SELECT * FROM gallery_sections WHERE section_key = ?').get(sectionKey);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Section not found' });
    }

    db.prepare(`
      UPDATE gallery_sections 
      SET title = ?, description = ?, is_active = ?, updated_at = CURRENT_TIMESTAMP 
      WHERE section_key = ?
    `).run(
      title !== undefined ? title : existing.title,
      description !== undefined ? description : existing.description,
      is_active !== undefined ? (is_active ? 1 : 0) : existing.is_active,
      sectionKey
    );

    const updated = db.prepare('SELECT * FROM gallery_sections WHERE section_key = ?').get(sectionKey);
    res.json({ success: true, data: updated });
  } catch (error) {
    console.error('Error updating section:', error);
    res.status(500).json({ success: false, error: 'Failed to update section' });
  }
};
