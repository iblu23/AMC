import pool from '../config/database.js';
import { uploadToStorage, deleteFromStorage } from '../middleware/upload.js';

function generateSlug(name) {
    return name
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/ł/g, 'l')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

export const getAllCategories = async (req, res) => {
    try {
        const { activeOnly = 'false' } = req.query;

        let query = 'SELECT * FROM procedure_categories';
        if (activeOnly === 'true') {
            query += ' WHERE is_active = 1';
        }
        query += ' ORDER BY order_index ASC, name ASC';

        const result = await pool.query(query);
        res.json({ success: true, data: result.rows });
    } catch (error) {
        console.error('Error fetching categories:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch categories' });
    }
};

export const getCategory = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query('SELECT * FROM procedure_categories WHERE id = $1', [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, error: 'Category not found' });
        }

        res.json({ success: true, data: result.rows[0] });
    } catch (error) {
        console.error('Error fetching category:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch category' });
    }
};

export const createCategory = async (req, res) => {
    try {
        const { name, description, order_index = 0, is_active = 1 } = req.body;

        if (!name) {
            return res.status(400).json({ success: false, error: 'Name is required' });
        }

        const slug = generateSlug(name);

        const result = await pool.query(
            `INSERT INTO procedure_categories (name, slug, description, order_index, is_active)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING *`,
            [name, slug, description || null, order_index, is_active]
        );

        res.status(201).json({ success: true, data: result.rows[0] });
    } catch (error) {
        console.error('Error creating category:', error);
        if (error.code === '23505') {
            return res
                .status(400)
                .json({ success: false, error: 'Category with this name already exists' });
        }
        res.status(500).json({ success: false, error: 'Failed to create category' });
    }
};

export const updateCategory = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, description, order_index, is_active } = req.body;

        const existing = await pool.query('SELECT * FROM procedure_categories WHERE id = $1', [id]);

        if (existing.rows.length === 0) {
            return res.status(404).json({ success: false, error: 'Category not found' });
        }

        const updates = [];
        const values = [];
        let paramCount = 1;

        if (name !== undefined) {
            updates.push(`name = $${paramCount}`);
            values.push(name);
            paramCount++;

            const slug = generateSlug(name);
            updates.push(`slug = $${paramCount}`);
            values.push(slug);
            paramCount++;
        }

        if (description !== undefined) {
            updates.push(`description = $${paramCount}`);
            values.push(description);
            paramCount++;
        }

        if (order_index !== undefined) {
            updates.push(`order_index = $${paramCount}`);
            values.push(order_index);
            paramCount++;
        }

        if (is_active !== undefined) {
            updates.push(`is_active = $${paramCount}`);
            values.push(is_active);
            paramCount++;
        }

        updates.push('updated_at = CURRENT_TIMESTAMP');
        values.push(id);

        const result = await pool.query(
            `UPDATE procedure_categories SET ${updates.join(', ')} WHERE id = $${paramCount} RETURNING *`,
            values
        );

        res.json({ success: true, data: result.rows[0] });
    } catch (error) {
        console.error('Error updating category:', error);
        if (error.code === '23505') {
            return res
                .status(400)
                .json({ success: false, error: 'Category with this name already exists' });
        }
        res.status(500).json({ success: false, error: 'Failed to update category' });
    }
};

export const deleteCategory = async (req, res) => {
    try {
        const { id } = req.params;

        const existing = await pool.query('SELECT * FROM procedure_categories WHERE id = $1', [id]);

        if (existing.rows.length === 0) {
            return res.status(404).json({ success: false, error: 'Category not found' });
        }

        const category = existing.rows[0];

        // Delete associated images from storage
        if (category.icon_url) {
            await deleteFromStorage(category.icon_url);
        }
        if (category.background_image_url) {
            await deleteFromStorage(category.background_image_url);
        }

        await pool.query('DELETE FROM procedure_categories WHERE id = $1', [id]);

        res.json({ success: true, message: 'Category deleted successfully' });
    } catch (error) {
        console.error('Error deleting category:', error);
        res.status(500).json({ success: false, error: 'Failed to delete category' });
    }
};

export const uploadCategoryIcon = async (req, res) => {
    try {
        const { id } = req.params;

        if (!req.file) {
            return res.status(400).json({ success: false, error: 'No file uploaded' });
        }

        const existing = await pool.query('SELECT * FROM procedure_categories WHERE id = $1', [id]);

        if (existing.rows.length === 0) {
            return res.status(404).json({ success: false, error: 'Category not found' });
        }

        const category = existing.rows[0];

        // Delete old icon if exists
        if (category.icon_url) {
            await deleteFromStorage(category.icon_url);
        }

        // Upload new icon
        const iconUrl = await uploadToStorage(req.file, 'category-icons');

        // Update database
        const result = await pool.query(
            'UPDATE procedure_categories SET icon_url = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
            [iconUrl, id]
        );

        res.json({ success: true, data: result.rows[0] });
    } catch (error) {
        console.error('Error uploading category icon:', error);
        res.status(500).json({ success: false, error: 'Failed to upload icon' });
    }
};

export const uploadCategoryBackground = async (req, res) => {
    try {
        const { id } = req.params;

        if (!req.file) {
            return res.status(400).json({ success: false, error: 'No file uploaded' });
        }

        const existing = await pool.query('SELECT * FROM procedure_categories WHERE id = $1', [id]);

        if (existing.rows.length === 0) {
            return res.status(404).json({ success: false, error: 'Category not found' });
        }

        const category = existing.rows[0];

        // Delete old background if exists
        if (category.background_image_url) {
            await deleteFromStorage(category.background_image_url);
        }

        // Upload new background
        const backgroundUrl = await uploadToStorage(req.file, 'category-backgrounds');

        // Update database
        const result = await pool.query(
            'UPDATE procedure_categories SET background_image_url = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
            [backgroundUrl, id]
        );

        res.json({ success: true, data: result.rows[0] });
    } catch (error) {
        console.error('Error uploading category background:', error);
        res.status(500).json({ success: false, error: 'Failed to upload background' });
    }
};

export const deleteCategoryIcon = async (req, res) => {
    try {
        const { id } = req.params;

        const existing = await pool.query('SELECT * FROM procedure_categories WHERE id = $1', [id]);

        if (existing.rows.length === 0) {
            return res.status(404).json({ success: false, error: 'Category not found' });
        }

        const category = existing.rows[0];

        if (category.icon_url) {
            await deleteFromStorage(category.icon_url);
        }

        const result = await pool.query(
            'UPDATE procedure_categories SET icon_url = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = $1 RETURNING *',
            [id]
        );

        res.json({ success: true, data: result.rows[0] });
    } catch (error) {
        console.error('Error deleting category icon:', error);
        res.status(500).json({ success: false, error: 'Failed to delete icon' });
    }
};

export const deleteCategoryBackground = async (req, res) => {
    try {
        const { id } = req.params;

        const existing = await pool.query('SELECT * FROM procedure_categories WHERE id = $1', [id]);

        if (existing.rows.length === 0) {
            return res.status(404).json({ success: false, error: 'Category not found' });
        }

        const category = existing.rows[0];

        if (category.background_image_url) {
            await deleteFromStorage(category.background_image_url);
        }

        const result = await pool.query(
            'UPDATE procedure_categories SET background_image_url = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = $1 RETURNING *',
            [id]
        );

        res.json({ success: true, data: result.rows[0] });
    } catch (error) {
        console.error('Error deleting category background:', error);
        res.status(500).json({ success: false, error: 'Failed to delete background' });
    }
};
