import db from '../config/database.js';
import { persistFile, removeFile } from '../middleware/upload.js';
import { applyTranslationsToRows, applyTranslationsToRow } from './translationsController.js';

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
export const getAllProcedures = async (req, res) => {
    try {
        const { category, subcategory, active_only = 'true', search } = req.query;

        let whereClause = '';
        const conditions = [];
        const params = [];
        let paramIdx = 1;

        if (active_only === 'true') {
            conditions.push('p.is_active = 1');
        }
        if (category) {
            conditions.push(`p.category = $${paramIdx++}`);
            params.push(category);
        }
        if (subcategory) {
            conditions.push(`p.subcategory = $${paramIdx++}`);
            params.push(subcategory);
        }
        if (search) {
            conditions.push(`(p.name ILIKE $${paramIdx} OR p.description ILIKE $${paramIdx})`);
            params.push(`%${search}%`);
            paramIdx++;
        }

        if (conditions.length > 0) {
            whereClause = 'WHERE ' + conditions.join(' AND ');
        }

        const { rows: procedures } = await db.query(
            `
      SELECT p.*, 
        STRING_AGG(DISTINCT sp.staff_id::text, ',') as assigned_staff_ids,
        COUNT(DISTINCT ps.id) as step_count
      FROM procedures p
      LEFT JOIN staff_procedures sp ON p.id = sp.procedure_id
      LEFT JOIN procedure_steps ps ON p.id = ps.procedure_id
      ${whereClause}
      GROUP BY p.id
      ORDER BY p.category, p.subcategory, p.name
    `,
            params
        );

        // Parse staff_ids for each procedure
        const processedProcedures = procedures.map((p) => ({
            ...p,
            assigned_staff_ids: p.assigned_staff_ids
                ? p.assigned_staff_ids.split(',').map(Number)
                : [],
            staff_ids: p.staff_ids ? JSON.parse(p.staff_ids) : [],
        }));

        const lang = req.query.lang;
        const translatedProcedures = await applyTranslationsToRows(
            processedProcedures,
            'procedures',
            lang
        );
        res.json({ success: true, data: translatedProcedures });
    } catch (error) {
        console.error('Error fetching procedures:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch procedures' });
    }
};

/**
 * Get featured procedures for homepage
 * GET /api/procedures/featured
 */
export const getFeaturedProcedures = async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 4;

        const { rows: procedures } = await db.query(
            `
      SELECT id, name, slug, category, subcategory, description, image_url, price, duration_minutes
      FROM procedures
      WHERE is_active = 1 AND is_featured = 1
      ORDER BY updated_at DESC
      LIMIT $1
    `,
            [limit]
        );

        const lang = req.query.lang;

        // If no featured procedures, fall back to latest active procedures with images
        if (procedures.length === 0) {
            const { rows: fallback } = await db.query(
                `
        SELECT id, name, slug, category, subcategory, description, image_url, price, duration_minutes
        FROM procedures
        WHERE is_active = 1 AND image_url IS NOT NULL AND image_url != ''
        ORDER BY updated_at DESC
        LIMIT $1
      `,
                [limit]
            );
            const translatedFallback = await applyTranslationsToRows(fallback, 'procedures', lang);
            return res.json({ success: true, data: translatedFallback });
        }

        const translatedProcedures = await applyTranslationsToRows(procedures, 'procedures', lang);
        res.json({ success: true, data: translatedProcedures });
    } catch (error) {
        console.error('Error fetching featured procedures:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch featured procedures' });
    }
};

/**
 * Get procedure categories
 * GET /api/procedures/categories
 */
export const getCategories = async (req, res) => {
    try {
        const { rows } = await db.query(`
      SELECT category, subcategory, COUNT(*) as count 
      FROM procedures 
      WHERE is_active = 1 AND category IS NOT NULL
      GROUP BY category, subcategory
      ORDER BY category, subcategory
    `);
        res.json({ success: true, data: rows });
    } catch (error) {
        console.error('Error fetching categories:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch categories' });
    }
};

/**
 * Get single procedure by slug or ID
 * GET /api/procedures/:slugOrId
 */
export const getProcedure = async (req, res) => {
    try {
        const { rows: procRows } = await db.query(
            `
      SELECT p.*, 
        STRING_AGG(DISTINCT sp.staff_id::text, ',') as assigned_staff_ids
      FROM procedures p
      LEFT JOIN staff_procedures sp ON p.id = sp.procedure_id
      WHERE p.slug = $1 OR p.id = $2
      GROUP BY p.id
    `,
            [req.params.slugOrId, isNaN(req.params.slugOrId) ? -1 : req.params.slugOrId]
        );

        const procedure = procRows[0];
        if (!procedure) {
            return res.status(404).json({ success: false, error: 'Procedure not found' });
        }

        // Get assigned staff details
        const { rows: assignedStaff } = await db.query(
            `
      SELECT s.id, s.name, s.title, s.specialization, s.image_url
      FROM staff s
      INNER JOIN staff_procedures sp ON s.id = sp.staff_id
      WHERE sp.procedure_id = $1
    `,
            [procedure.id]
        );

        // Get steps
        const { rows: steps } = await db.query(
            `
      SELECT ps.*, i.url as image_url, i.filename as image_filename, i.alt_text as image_alt
      FROM procedure_steps ps
      LEFT JOIN images i ON ps.image_id = i.id
      WHERE ps.procedure_id = $1
      ORDER BY ps.order_index ASC
    `,
            [procedure.id]
        );

        const lang = req.query.lang;
        const translatedProcedure = await applyTranslationsToRow(procedure, 'procedures', lang);
        const translatedSteps = await applyTranslationsToRows(steps, 'procedure_steps', lang);

        res.json({
            success: true,
            data: {
                ...translatedProcedure,
                assigned_staff_ids: procedure.assigned_staff_ids
                    ? procedure.assigned_staff_ids.split(',').map(Number)
                    : [],
                staff_ids: procedure.staff_ids ? JSON.parse(procedure.staff_ids) : [],
                assigned_staff: assignedStaff,
                steps: translatedSteps,
            },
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
export const getPriceHistory = async (req, res) => {
    try {
        const { rows } = await db.query(
            `
      SELECT ph.*, au.name as changed_by_name
      FROM price_history ph
      LEFT JOIN admin_users au ON ph.changed_by = au.id
      WHERE ph.procedure_id = $1
      ORDER BY ph.changed_at DESC
      LIMIT 50
    `,
            [req.params.id]
        );

        res.json({ success: true, data: rows });
    } catch (error) {
        console.error('Error fetching price history:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch price history' });
    }
};

/**
 * Create procedure (admin only)
 * POST /api/procedures
 */
export const createProcedure = async (req, res) => {
    try {
        const {
            name,
            category,
            subcategory,
            description,
            requirements,
            price,
            price_text,
            duration_minutes,
            staff_ids,
            service_id,
            is_active,
            is_featured,
        } = req.body;

        if (!name) {
            return res.status(400).json({ success: false, error: 'Name is required' });
        }

        let slug = generateSlug(name);
        const { rows: slugRows } = await db.query('SELECT id FROM procedures WHERE slug = $1', [
            slug,
        ]);
        if (slugRows[0]) {
            slug = `${slug}-${Date.now()}`;
        }

        const image_url = req.file ? (await persistFile(req.file, 'procedures')).url : null;
        const parsedPrice = parseFloat(price) || 0;
        const parsedServiceId = service_id ? parseInt(service_id, 10) : null;
        const parsedIsActive = is_active === 'false' || is_active === false ? 0 : 1;
        const parsedIsFeatured = is_featured === 'true' || is_featured === true ? 1 : 0;

        const { rows: insertRows } = await db.query(
            `
      INSERT INTO procedures (name, slug, category, subcategory, description, requirements, price, price_text, duration_minutes, image_url, staff_ids, service_id, is_active, is_featured)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14) RETURNING *
    `,
            [
                name,
                slug,
                category || null,
                subcategory || null,
                description || null,
                requirements || null,
                parsedPrice,
                price_text || null,
                duration_minutes || 60,
                image_url,
                staff_ids
                    ? JSON.stringify(Array.isArray(staff_ids) ? staff_ids : JSON.parse(staff_ids))
                    : null,
                parsedServiceId,
                parsedIsActive,
                parsedIsFeatured,
            ]
        );

        const newProcedure = insertRows[0];

        // Link staff to procedure
        if (staff_ids) {
            const staffArray = Array.isArray(staff_ids) ? staff_ids : JSON.parse(staff_ids);
            for (const staffId of staffArray) {
                await db.query(
                    'INSERT INTO staff_procedures (staff_id, procedure_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
                    [staffId, newProcedure.id]
                );
            }
        }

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
export const updateProcedure = async (req, res) => {
    try {
        const { rows: existingRows } = await db.query('SELECT * FROM procedures WHERE id = $1', [
            req.params.id,
        ]);
        const existing = existingRows[0];
        if (!existing) {
            return res.status(404).json({ success: false, error: 'Procedure not found' });
        }

        const {
            name,
            category,
            subcategory,
            description,
            requirements,
            price,
            price_text,
            duration_minutes,
            is_active,
            is_featured,
            staff_ids,
            service_id,
        } = req.body;
        let image_url = existing.image_url;

        if (req.file) {
            if (existing.image_url) {
                await removeFile(existing.image_url);
            }
            image_url = (await persistFile(req.file, 'procedures')).url;
        }

        const newPrice = price !== undefined ? parseFloat(price) : existing.price;
        const newServiceId =
            service_id !== undefined
                ? service_id
                    ? parseInt(service_id, 10)
                    : null
                : existing.service_id;
        const newIsActive =
            is_active !== undefined
                ? is_active === 'false' || is_active === false
                    ? 0
                    : 1
                : existing.is_active;
        const newIsFeatured =
            is_featured !== undefined
                ? is_featured === 'true' || is_featured === true
                    ? 1
                    : 0
                : existing.is_featured || 0;

        // Track price change
        if (price !== undefined && newPrice !== existing.price) {
            await db.query(
                `
        INSERT INTO price_history (procedure_id, old_price, new_price, changed_by)
        VALUES ($1, $2, $3, $4)
      `,
                [req.params.id, existing.price, newPrice, req.user?.id || null]
            );
        }

        const newPriceText = price_text !== undefined ? price_text || null : existing.price_text;

        await db.query(
            `
      UPDATE procedures SET 
        name = $1, category = $2, subcategory = $3, description = $4, requirements = $5,
        price = $6, price_text = $7, duration_minutes = $8, image_url = $9, is_active = $10, is_featured = $11, staff_ids = $12,
        service_id = $13, updated_at = CURRENT_TIMESTAMP
      WHERE id = $14
    `,
            [
                name || existing.name,
                category !== undefined ? category : existing.category,
                subcategory !== undefined ? subcategory : existing.subcategory,
                description !== undefined ? description : existing.description,
                requirements !== undefined ? requirements : existing.requirements,
                newPrice,
                newPriceText,
                duration_minutes || existing.duration_minutes,
                image_url,
                newIsActive,
                newIsFeatured,
                staff_ids
                    ? JSON.stringify(Array.isArray(staff_ids) ? staff_ids : JSON.parse(staff_ids))
                    : existing.staff_ids,
                newServiceId,
                req.params.id,
            ]
        );

        // Update staff links
        if (staff_ids !== undefined) {
            await db.query('DELETE FROM staff_procedures WHERE procedure_id = $1', [req.params.id]);
            const staffArray = staff_ids
                ? Array.isArray(staff_ids)
                    ? staff_ids
                    : JSON.parse(staff_ids)
                : [];
            for (const staffId of staffArray) {
                await db.query(
                    'INSERT INTO staff_procedures (staff_id, procedure_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
                    [staffId, req.params.id]
                );
            }
        }

        const { rows } = await db.query('SELECT * FROM procedures WHERE id = $1', [req.params.id]);
        res.json({ success: true, data: rows[0] });
    } catch (error) {
        console.error('Error updating procedure:', error);
        res.status(500).json({ success: false, error: 'Failed to update procedure' });
    }
};

/**
 * Bulk update procedure prices (admin only)
 * PATCH /api/procedures/bulk-price-update
 */
export const bulkPriceUpdate = async (req, res) => {
    try {
        const { updates } = req.body; // Array of { id, price }

        if (!Array.isArray(updates) || updates.length === 0) {
            return res.status(400).json({ success: false, error: 'Updates array is required' });
        }

        const client = await db.connect();
        try {
            await client.query('BEGIN');
            for (const { id, price } of updates) {
                const { rows } = await client.query('SELECT price FROM procedures WHERE id = $1', [
                    id,
                ]);
                if (rows[0] && rows[0].price !== parseFloat(price)) {
                    await client.query(
                        'INSERT INTO price_history (procedure_id, old_price, new_price, changed_by) VALUES ($1, $2, $3, $4)',
                        [id, rows[0].price, parseFloat(price), req.user?.id || null]
                    );
                    await client.query(
                        'UPDATE procedures SET price = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
                        [parseFloat(price), id]
                    );
                }
            }
            await client.query('COMMIT');
        } catch (txErr) {
            await client.query('ROLLBACK');
            throw txErr;
        } finally {
            client.release();
        }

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
export const assignStaff = async (req, res) => {
    try {
        const { staff_ids } = req.body;

        if (!Array.isArray(staff_ids)) {
            return res.status(400).json({ success: false, error: 'staff_ids array is required' });
        }

        const { rows } = await db.query('SELECT id FROM procedures WHERE id = $1', [req.params.id]);
        if (!rows[0]) {
            return res.status(404).json({ success: false, error: 'Procedure not found' });
        }

        // Clear existing links and add new ones
        await db.query('DELETE FROM staff_procedures WHERE procedure_id = $1', [req.params.id]);

        for (const staffId of staff_ids) {
            await db.query(
                'INSERT INTO staff_procedures (staff_id, procedure_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
                [staffId, req.params.id]
            );
        }

        // Update staff_ids JSON field
        await db.query(
            'UPDATE procedures SET staff_ids = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
            [JSON.stringify(staff_ids), req.params.id]
        );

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
export const getPriceList = async (req, res) => {
    try {
        const { rows: procedures } = await db.query(`
      SELECT id, name, category, subcategory, price, price_text
      FROM procedures
      WHERE is_active = 1 AND (price > 0 OR price_text IS NOT NULL)
      ORDER BY category, subcategory, name
    `);

        const lang = req.query.lang;
        const translatedProcs = await applyTranslationsToRows(procedures, 'procedures', lang);

        // Group translated procedures by category
        const translatedGrouped = translatedProcs.reduce((acc, proc) => {
            const category = proc.category || 'Inne';
            if (!acc[category]) {
                acc[category] = [];
            }
            acc[category].push({
                id: proc.id,
                name: proc.name,
                price: proc.price,
                price_text: proc.price_text,
                subcategory: proc.subcategory,
            });
            return acc;
        }, {});

        // Convert to array format expected by frontend Pricing component
        const priceList = Object.entries(translatedGrouped).map(([category, items]) => ({
            category,
            items: items.map((item) => ({
                name: item.name,
                price: item.price_text || `${item.price.toLocaleString('pl-PL')} zł`,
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
export const deleteProcedure = async (req, res) => {
    try {
        const { rows } = await db.query('SELECT * FROM procedures WHERE id = $1', [req.params.id]);
        const existing = rows[0];
        if (!existing) {
            return res.status(404).json({ success: false, error: 'Procedure not found' });
        }

        if (existing.image_url) {
            await removeFile(existing.image_url);
        }

        await db.query('DELETE FROM procedures WHERE id = $1', [req.params.id]);
        res.json({ success: true, message: 'Procedure deleted successfully' });
    } catch (error) {
        console.error('Error deleting procedure:', error);
        res.status(500).json({ success: false, error: 'Failed to delete procedure' });
    }
};

/**
 * Bulk delete procedures (admin only)
 * DELETE /api/procedures/bulk
 */
export const bulkDeleteProcedures = async (req, res) => {
    try {
        const { ids } = req.body;

        if (!Array.isArray(ids) || ids.length === 0) {
            return res.status(400).json({ success: false, error: 'IDs array is required' });
        }

        const { rows } = await db.query(
            'SELECT id, image_url FROM procedures WHERE id = ANY($1::int[])',
            [ids]
        );

        // Clean up image files (best-effort)
        for (const proc of rows) {
            if (proc.image_url) {
                try {
                    await removeFile(proc.image_url);
                } catch (fileErr) {
                    console.warn(`Failed to remove file ${proc.image_url}:`, fileErr.message);
                }
            }
        }

        // Delete procedures — child records cleaned up via ON DELETE CASCADE
        await db.query('DELETE FROM procedures WHERE id = ANY($1::int[])', [ids]);

        res.json({ success: true, message: `Deleted ${rows.length} procedures` });
    } catch (error) {
        console.error('Error bulk deleting procedures:', error);
        res.status(500).json({ success: false, error: 'Failed to bulk delete procedures' });
    }
};

/**
 * Delete category (admin only)
 * DELETE /api/procedures/categories/:category
 */
export const deleteCategory = async (req, res) => {
    try {
        const { category } = req.params;
        const { subcategory } = req.query;

        if (!category) {
            return res.status(400).json({ success: false, error: 'Category is required' });
        }

        let whereClause = 'category = $1';
        const params = [category];

        if (subcategory) {
            whereClause += ' AND subcategory = $2';
            params.push(subcategory);
        }

        const { rows } = await db.query(
            `SELECT id, image_url FROM procedures WHERE ${whereClause}`,
            params
        );

        if (rows.length === 0) {
            return res
                .status(404)
                .json({ success: false, error: 'No procedures found in this category' });
        }

        // Clean up image files (best-effort, don't block deletion on file errors)
        for (const proc of rows) {
            if (proc.image_url) {
                try {
                    await removeFile(proc.image_url);
                } catch (fileErr) {
                    console.warn(`Failed to remove file ${proc.image_url}:`, fileErr.message);
                }
            }
        }

        // Delete procedures — child records (procedure_steps, staff_procedures, price_history)
        // are cleaned up automatically via ON DELETE CASCADE
        await db.query(`DELETE FROM procedures WHERE ${whereClause}`, params);

        res.json({ success: true, message: `Deleted ${rows.length} procedures from category` });
    } catch (error) {
        console.error('Error deleting category:', error);
        res.status(500).json({ success: false, error: 'Failed to delete category' });
    }
};

/**
 * Upload procedure icon (admin only)
 * POST /api/procedures/:id/upload-icon
 */
export const uploadIcon = async (req, res) => {
    try {
        const { rows } = await db.query('SELECT * FROM procedures WHERE id = $1', [req.params.id]);
        const existing = rows[0];
        if (!existing) {
            return res.status(404).json({ success: false, error: 'Procedure not found' });
        }

        if (!req.file) {
            return res.status(400).json({ success: false, error: 'No file uploaded' });
        }

        if (existing.icon_url) {
            await removeFile(existing.icon_url);
        }

        const icon_url = (await persistFile(req.file, 'procedure-icons')).url;

        await db.query(
            'UPDATE procedures SET icon_url = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
            [icon_url, req.params.id]
        );

        res.json({ success: true, data: { icon_url } });
    } catch (error) {
        console.error('Error uploading icon:', error);
        res.status(500).json({ success: false, error: 'Failed to upload icon' });
    }
};

/**
 * Upload procedure card photo (admin only)
 * POST /api/procedures/:id/upload-card-photo
 */
export const uploadCardPhoto = async (req, res) => {
    try {
        const { rows } = await db.query('SELECT * FROM procedures WHERE id = $1', [req.params.id]);
        const existing = rows[0];
        if (!existing) {
            return res.status(404).json({ success: false, error: 'Procedure not found' });
        }

        if (!req.file) {
            return res.status(400).json({ success: false, error: 'No file uploaded' });
        }

        if (existing.image_url) {
            await removeFile(existing.image_url);
        }

        const image_url = (await persistFile(req.file, 'procedures')).url;

        await db.query(
            'UPDATE procedures SET image_url = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
            [image_url, req.params.id]
        );

        res.json({ success: true, data: { image_url } });
    } catch (error) {
        console.error('Error uploading card photo:', error);
        res.status(500).json({ success: false, error: 'Failed to upload card photo' });
    }
};
