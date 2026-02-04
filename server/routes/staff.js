import express from 'express';
import db from '../config/database.js';
import { upload, getFileUrl, deleteFile } from '../middleware/upload.js';
import { authMiddleware, adminOnly } from '../middleware/auth.js';

const router = express.Router();

// GET /api/staff - Get all staff members
router.get('/', (req, res) => {
  try {
    const { active_only = 'true' } = req.query;
    let query = 'SELECT * FROM staff';
    if (active_only === 'true') {
      query += ' WHERE is_active = 1';
    }
    query += ' ORDER BY order_index ASC, name ASC';
    
    const staff = db.prepare(query).all();
    res.json({ success: true, data: staff });
  } catch (error) {
    console.error('Error fetching staff:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch staff' });
  }
});

// GET /api/staff/:id - Get single staff member
router.get('/:id', (req, res) => {
  try {
    const staff = db.prepare('SELECT * FROM staff WHERE id = ?').get(req.params.id);
    if (!staff) {
      return res.status(404).json({ success: false, error: 'Staff member not found' });
    }
    res.json({ success: true, data: staff });
  } catch (error) {
    console.error('Error fetching staff member:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch staff member' });
  }
});

// POST /api/staff - Create staff member (admin only)
router.post('/', authMiddleware, adminOnly, upload.single('image'), (req, res) => {
  try {
    const { name, title, specialization, bio, email, phone, order_index } = req.body;
    
    if (!name || !title) {
      return res.status(400).json({ success: false, error: 'Name and title are required' });
    }
    
    const image_url = req.file ? getFileUrl(req.file.filename, 'staff') : null;
    
    const result = db.prepare(`
      INSERT INTO staff (name, title, specialization, bio, image_url, email, phone, order_index)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(name, title, specialization || null, bio || null, image_url, email || null, phone || null, order_index || 0);
    
    const newStaff = db.prepare('SELECT * FROM staff WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ success: true, data: newStaff });
  } catch (error) {
    console.error('Error creating staff member:', error);
    res.status(500).json({ success: false, error: 'Failed to create staff member' });
  }
});

// PUT /api/staff/:id - Update staff member (admin only)
router.put('/:id', authMiddleware, adminOnly, upload.single('image'), (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM staff WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Staff member not found' });
    }
    
    const { name, title, specialization, bio, email, phone, order_index, is_active } = req.body;
    let image_url = existing.image_url;
    
    if (req.file) {
      // Delete old image if exists
      if (existing.image_url) {
        deleteFile(existing.image_url.replace('/uploads/', ''));
      }
      image_url = getFileUrl(req.file.filename, 'staff');
    }
    
    db.prepare(`
      UPDATE staff SET 
        name = ?, title = ?, specialization = ?, bio = ?, 
        image_url = ?, email = ?, phone = ?, order_index = ?, 
        is_active = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      name || existing.name,
      title || existing.title,
      specialization !== undefined ? specialization : existing.specialization,
      bio !== undefined ? bio : existing.bio,
      image_url,
      email !== undefined ? email : existing.email,
      phone !== undefined ? phone : existing.phone,
      order_index !== undefined ? order_index : existing.order_index,
      is_active !== undefined ? (is_active ? 1 : 0) : existing.is_active,
      req.params.id
    );
    
    const updated = db.prepare('SELECT * FROM staff WHERE id = ?').get(req.params.id);
    res.json({ success: true, data: updated });
  } catch (error) {
    console.error('Error updating staff member:', error);
    res.status(500).json({ success: false, error: 'Failed to update staff member' });
  }
});

// DELETE /api/staff/:id - Delete staff member (admin only)
router.delete('/:id', authMiddleware, adminOnly, (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM staff WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Staff member not found' });
    }
    
    // Delete associated image
    if (existing.image_url) {
      deleteFile(existing.image_url.replace('/uploads/', ''));
    }
    
    db.prepare('DELETE FROM staff WHERE id = ?').run(req.params.id);
    res.json({ success: true, message: 'Staff member deleted successfully' });
  } catch (error) {
    console.error('Error deleting staff member:', error);
    res.status(500).json({ success: false, error: 'Failed to delete staff member' });
  }
});

export default router;
