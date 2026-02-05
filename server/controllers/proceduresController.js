import db from '../config/database.js';
import { getFileUrl, deleteFile, moveToCategory } from '../middleware/upload.js';

const generateSlug = (name) => {
  return name
    .toLowerCase()
    .replace(/[ąàáâãäå]/g, 'a')
    .replace(/[ęèéêë]/g, 'e')
    .replace(/[ìíîï]/g, 'i')
    .replace(/[ółòóôõö]/g, 'o')
    .replace(/[ùúûü]/g, 'u')
    .replace(/[ćç]/g, 'c')
    .replace(/[ńñ]/g, 'n')
    .replace(/[śš]/g, 's')
    .replace(/[źżž]/g, 'z')
    .replace(/[łľ]/g, 'l')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .substring(0, 100);
};

/**
 * Get all procedures
 * GET /api/procedures
 */
export const getAllProcedures = (req, res) => {
  try {
    const { category, subcategory, active_only = 'true', search } = req.query;

    let whereClause = '';
    const conditions = [];
    const params = [];

    if (active_only === 'true') {
      conditions.push('p.is_active = 1');
    }
    if (category) {
      conditions.push('p.category = ?');
      params.push(category);
    }
    if (subcategory) {
      conditions.push('p.subcategory = ?');
      params.push(subcategory);
    }
    if (search) {
      conditions.push('(p.name LIKE ? OR p.description LIKE ?)');
      params.push(`%${search}%`, `%${search}%`);
    }

    if (conditions.length > 0) {
      whereClause = 'WHERE ' + conditions.join(' AND ');
    }

    const procedures = db.prepare(`
      SELECT p.*, 
        GROUP_CONCAT(DISTINCT sp.staff_id) as assigned_staff_ids,
        COUNT(DISTINCT ps.id) as step_count
      FROM procedures p
      LEFT JOIN staff_procedures sp ON p.id = sp.procedure_id
      LEFT JOIN procedure_steps ps ON p.id = ps.procedure_id
      ${whereClause}
      GROUP BY p.id
      ORDER BY p.category, p.subcategory, p.name
    `).all(...params);

    // Parse staff_ids for each procedure
    const processedProcedures = procedures.map(p => ({
      ...p,
      assigned_staff_ids: p.assigned_staff_ids ? p.assigned_staff_ids.split(',').map(Number) : [],
      staff_ids: p.staff_ids ? JSON.parse(p.staff_ids) : []
    }));

    res.json({ success: true, data: processedProcedures });
  } catch (error) {
    console.error('Error fetching procedures:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch procedures' });
  }
};

/**
 * Get featured procedures for homepage
 * GET /api/procedures/featured
 */
export const getFeaturedProcedures = (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 4;
    
    const procedures = db.prepare(`
      SELECT id, name, slug, category, subcategory, description, image_url, price, duration_minutes
      FROM procedures
      WHERE is_active = 1 AND is_featured = 1
      ORDER BY updated_at DESC
      LIMIT ?
    `).all(limit);

    // If no featured procedures, fall back to latest active procedures with images
    if (procedures.length === 0) {
      const fallback = db.prepare(`
        SELECT id, name, slug, category, subcategory, description, image_url, price, duration_minutes
        FROM procedures
        WHERE is_active = 1 AND image_url IS NOT NULL AND image_url != ''
        ORDER BY updated_at DESC
        LIMIT ?
      `).all(limit);
      return res.json({ success: true, data: fallback });
    }

    res.json({ success: true, data: procedures });
  } catch (error) {
    console.error('Error fetching featured procedures:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch featured procedures' });
  }
};

/**
 * Get procedure categories
 * GET /api/procedures/categories
 */
export const getCategories = (req, res) => {
  try {
    const categories = db.prepare(`
      SELECT category, subcategory, COUNT(*) as count 
      FROM procedures 
      WHERE is_active = 1 AND category IS NOT NULL
      GROUP BY category, subcategory
      ORDER BY category, subcategory
    `).all();
    res.json({ success: true, data: categories });
  } catch (error) {
    console.error('Error fetching categories:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch categories' });
  }
};

/**
 * Get single procedure by slug or ID
 * GET /api/procedures/:slugOrId
 */
export const getProcedure = (req, res) => {
  try {
    const procedure = db.prepare(`
      SELECT p.*, 
        GROUP_CONCAT(DISTINCT sp.staff_id) as assigned_staff_ids
      FROM procedures p
      LEFT JOIN staff_procedures sp ON p.id = sp.procedure_id
      WHERE p.slug = ? OR p.id = ?
      GROUP BY p.id
    `).get(req.params.slugOrId, req.params.slugOrId);

    if (!procedure) {
      return res.status(404).json({ success: false, error: 'Procedure not found' });
    }

    // Get assigned staff details
    const assignedStaff = db.prepare(`
      SELECT s.id, s.name, s.title, s.specialization, s.image_url
      FROM staff s
      INNER JOIN staff_procedures sp ON s.id = sp.staff_id
      WHERE sp.procedure_id = ?
    `).all(procedure.id);

    // Get steps
    const steps = db.prepare(`
      SELECT ps.*, i.url as image_url, i.filename as image_filename, i.alt_text as image_alt
      FROM procedure_steps ps
      LEFT JOIN images i ON ps.image_id = i.id
      WHERE ps.procedure_id = ?
      ORDER BY ps.order_index ASC
    `).all(procedure.id);

    res.json({
      success: true,
      data: {
        ...procedure,
        assigned_staff_ids: procedure.assigned_staff_ids ? procedure.assigned_staff_ids.split(',').map(Number) : [],
        staff_ids: procedure.staff_ids ? JSON.parse(procedure.staff_ids) : [],
        assigned_staff: assignedStaff,
        steps: steps
      }
    });
  } catch (error) {
    console.error('Error fetching procedure:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch procedure' });
  }
};

/**
 * Get procedure price history
 * GET /api/procedures/:id/price-history
 */
export const getPriceHistory = (req, res) => {
  try {
    const history = db.prepare(`
      SELECT ph.*, au.name as changed_by_name
      FROM price_history ph
      LEFT JOIN admin_users au ON ph.changed_by = au.id
      WHERE ph.procedure_id = ?
      ORDER BY ph.changed_at DESC
      LIMIT 50
    `).all(req.params.id);

    res.json({ success: true, data: history });
  } catch (error) {
    console.error('Error fetching price history:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch price history' });
  }
};

/**
 * Create procedure (admin only)
 * POST /api/procedures
 */
export const createProcedure = (req, res) => {
  try {
    const { name, category, subcategory, description, requirements, price, duration_minutes, staff_ids, service_id, is_active, is_featured } = req.body;

    if (!name) {
      return res.status(400).json({ success: false, error: 'Name is required' });
    }

    let slug = generateSlug(name);
    const existing = db.prepare('SELECT id FROM procedures WHERE slug = ?').get(slug);
    if (existing) {
      slug = `${slug}-${Date.now()}`;
    }

    if (req.file) {
      moveToCategory(req.file.filename, 'procedures');
    }
    const image_url = req.file ? getFileUrl(req.file.filename, 'procedures') : null;
    const parsedPrice = parseFloat(price) || 0;
    const parsedServiceId = service_id ? parseInt(service_id, 10) : null;
    const parsedIsActive = is_active === 'false' || is_active === false ? 0 : 1;
    const parsedIsFeatured = is_featured === 'true' || is_featured === true ? 1 : 0;

    const result = db.prepare(`
      INSERT INTO procedures (name, slug, category, subcategory, description, requirements, price, duration_minutes, image_url, staff_ids, service_id, is_active, is_featured)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      name,
      slug,
      category || null,
      subcategory || null,
      description || null,
      requirements || null,
      parsedPrice,
      duration_minutes || 60,
      image_url,
      staff_ids ? JSON.stringify(Array.isArray(staff_ids) ? staff_ids : JSON.parse(staff_ids)) : null,
      parsedServiceId,
      parsedIsActive,
      parsedIsFeatured
    );

    // Link staff to procedure
    if (staff_ids) {
      const staffArray = Array.isArray(staff_ids) ? staff_ids : JSON.parse(staff_ids);
      const insertStaffLink = db.prepare('INSERT OR IGNORE INTO staff_procedures (staff_id, procedure_id) VALUES (?, ?)');
      staffArray.forEach(staffId => {
        insertStaffLink.run(staffId, result.lastInsertRowid);
      });
    }

    const newProcedure = db.prepare('SELECT * FROM procedures WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ success: true, data: newProcedure });
  } catch (error) {
    console.error('Error creating procedure:', error);
    res.status(500).json({ success: false, error: 'Failed to create procedure' });
  }
};

/**
 * Update procedure (admin only)
 * PUT /api/procedures/:id
 */
export const updateProcedure = (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM procedures WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Procedure not found' });
    }

    const { name, category, subcategory, description, requirements, price, duration_minutes, is_active, is_featured, staff_ids, service_id } = req.body;
    let image_url = existing.image_url;

    if (req.file) {
      if (existing.image_url) {
        deleteFile(existing.image_url.replace('/uploads/', ''));
      }
      moveToCategory(req.file.filename, 'procedures');
      image_url = getFileUrl(req.file.filename, 'procedures');
    }

    const newPrice = price !== undefined ? parseFloat(price) : existing.price;
    const newServiceId = service_id !== undefined ? (service_id ? parseInt(service_id, 10) : null) : existing.service_id;
    const newIsActive = is_active !== undefined ? (is_active === 'false' || is_active === false ? 0 : 1) : existing.is_active;
    const newIsFeatured = is_featured !== undefined ? (is_featured === 'true' || is_featured === true ? 1 : 0) : (existing.is_featured || 0);

    // Track price change
    if (price !== undefined && newPrice !== existing.price) {
      db.prepare(`
        INSERT INTO price_history (procedure_id, old_price, new_price, changed_by)
        VALUES (?, ?, ?, ?)
      `).run(req.params.id, existing.price, newPrice, req.user?.id || null);
    }

    db.prepare(`
      UPDATE procedures SET 
        name = ?, category = ?, subcategory = ?, description = ?, requirements = ?,
        price = ?, duration_minutes = ?, image_url = ?, is_active = ?, is_featured = ?, staff_ids = ?,
        service_id = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      name || existing.name,
      category !== undefined ? category : existing.category,
      subcategory !== undefined ? subcategory : existing.subcategory,
      description !== undefined ? description : existing.description,
      requirements !== undefined ? requirements : existing.requirements,
      newPrice,
      duration_minutes || existing.duration_minutes,
      image_url,
      newIsActive,
      newIsFeatured,
      staff_ids ? JSON.stringify(Array.isArray(staff_ids) ? staff_ids : JSON.parse(staff_ids)) : existing.staff_ids,
      newServiceId,
      req.params.id
    );

    // Update staff links
    if (staff_ids !== undefined) {
      db.prepare('DELETE FROM staff_procedures WHERE procedure_id = ?').run(req.params.id);
      const staffArray = staff_ids ? (Array.isArray(staff_ids) ? staff_ids : JSON.parse(staff_ids)) : [];
      const insertStaffLink = db.prepare('INSERT OR IGNORE INTO staff_procedures (staff_id, procedure_id) VALUES (?, ?)');
      staffArray.forEach(staffId => {
        insertStaffLink.run(staffId, req.params.id);
      });
    }

    const updated = db.prepare('SELECT * FROM procedures WHERE id = ?').get(req.params.id);
    res.json({ success: true, data: updated });
  } catch (error) {
    console.error('Error updating procedure:', error);
    res.status(500).json({ success: false, error: 'Failed to update procedure' });
  }
};

/**
 * Bulk update procedure prices (admin only)
 * PATCH /api/procedures/bulk-price-update
 */
export const bulkPriceUpdate = (req, res) => {
  try {
    const { updates } = req.body; // Array of { id, price }

    if (!Array.isArray(updates) || updates.length === 0) {
      return res.status(400).json({ success: false, error: 'Updates array is required' });
    }

    const updateStmt = db.prepare(`
      UPDATE procedures SET price = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?
    `);
    const insertHistory = db.prepare(`
      INSERT INTO price_history (procedure_id, old_price, new_price, changed_by) VALUES (?, ?, ?, ?)
    `);
    const getPrice = db.prepare('SELECT price FROM procedures WHERE id = ?');

    const transaction = db.transaction(() => {
      updates.forEach(({ id, price }) => {
        const current = getPrice.get(id);
        if (current && current.price !== parseFloat(price)) {
          insertHistory.run(id, current.price, parseFloat(price), req.user?.id || null);
          updateStmt.run(parseFloat(price), id);
        }
      });
    });

    transaction();

    res.json({ success: true, message: `Updated ${updates.length} procedure prices` });
  } catch (error) {
    console.error('Error bulk updating prices:', error);
    res.status(500).json({ success: false, error: 'Failed to bulk update prices' });
  }
};

/**
 * Assign staff to procedure (admin only)
 * PATCH /api/procedures/:id/assign-staff
 */
export const assignStaff = (req, res) => {
  try {
    const { staff_ids } = req.body;

    if (!Array.isArray(staff_ids)) {
      return res.status(400).json({ success: false, error: 'staff_ids array is required' });
    }

    const existing = db.prepare('SELECT id FROM procedures WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Procedure not found' });
    }

    // Clear existing links and add new ones
    db.prepare('DELETE FROM staff_procedures WHERE procedure_id = ?').run(req.params.id);

    const insertStaffLink = db.prepare('INSERT OR IGNORE INTO staff_procedures (staff_id, procedure_id) VALUES (?, ?)');
    staff_ids.forEach(staffId => {
      insertStaffLink.run(staffId, req.params.id);
    });

    // Update staff_ids JSON field
    db.prepare('UPDATE procedures SET staff_ids = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
      .run(JSON.stringify(staff_ids), req.params.id);

    res.json({ success: true, message: 'Staff assigned successfully' });
  } catch (error) {
    console.error('Error assigning staff:', error);
    res.status(500).json({ success: false, error: 'Failed to assign staff' });
  }
};

/**
 * Get price list for frontend - grouped by category
 * GET /api/procedures/price-list
 */
export const getPriceList = (req, res) => {
  try {
    const procedures = db.prepare(`
      SELECT id, name, category, price, subcategory
      FROM procedures
      WHERE is_active = 1 AND price > 0
      ORDER BY category, name
    `).all();

    // Group by category
    const grouped = procedures.reduce((acc, proc) => {
      const category = proc.category || 'Inne';
      if (!acc[category]) {
        acc[category] = [];
      }
      acc[category].push({
        id: proc.id,
        name: proc.name,
        price: proc.price,
        subcategory: proc.subcategory,
      });
      return acc;
    }, {});

    // Convert to array format expected by frontend
    const priceList = Object.entries(grouped).map(([category, items]) => ({
      category,
      items: items.map(item => ({
        name: item.name,
        price: `od ${item.price.toLocaleString('pl-PL')} zł`,
      })),
    }));

    res.json({ success: true, data: priceList });
  } catch (error) {
    console.error('Error fetching price list:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch price list' });
  }
};

/**
 * Delete procedure (admin only)
 * DELETE /api/procedures/:id
 */
export const deleteProcedure = (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM procedures WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Procedure not found' });
    }

    if (existing.image_url) {
      deleteFile(existing.image_url.replace('/uploads/', ''));
    }

    db.prepare('DELETE FROM procedures WHERE id = ?').run(req.params.id);
    res.json({ success: true, message: 'Procedure deleted successfully' });
  } catch (error) {
    console.error('Error deleting procedure:', error);
    res.status(500).json({ success: false, error: 'Failed to delete procedure' });
  }
};
