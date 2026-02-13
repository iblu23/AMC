import db from '../config/database.js';

/**
 * Get all theme presets
 * GET /api/settings/theme-presets
 */
export const getAllPresets = async (req, res) => {
    try {
        const { rows } = await db.query(
            'SELECT id, preset_id, name, description, version, config_json, is_builtin, is_active, order_index, created_at, updated_at FROM theme_presets WHERE is_active = 1 ORDER BY order_index ASC, created_at ASC'
        );

        const presets = rows.map((row) => ({
            id: row.id,
            presetId: row.preset_id,
            name: row.name,
            description: row.description,
            version: row.version,
            config: JSON.parse(row.config_json),
            isBuiltin: !!row.is_builtin,
            orderIndex: row.order_index,
            createdAt: row.created_at,
            updatedAt: row.updated_at,
        }));

        res.json({ success: true, data: presets });
    } catch (error) {
        console.error('Error fetching theme presets:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch theme presets' });
    }
};

/**
 * Get a single theme preset by preset_id
 * GET /api/settings/theme-presets/:presetId
 */
export const getPresetById = async (req, res) => {
    try {
        const { presetId } = req.params;
        const { rows } = await db.query(
            'SELECT id, preset_id, name, description, version, config_json, is_builtin, is_active, order_index, created_at, updated_at FROM theme_presets WHERE preset_id = $1',
            [presetId]
        );

        if (!rows[0]) {
            return res.status(404).json({ success: false, error: 'Theme preset not found' });
        }

        const row = rows[0];
        const preset = {
            id: row.id,
            presetId: row.preset_id,
            name: row.name,
            description: row.description,
            version: row.version,
            config: JSON.parse(row.config_json),
            isBuiltin: !!row.is_builtin,
            orderIndex: row.order_index,
            createdAt: row.created_at,
            updatedAt: row.updated_at,
        };

        res.json({ success: true, data: preset });
    } catch (error) {
        console.error('Error fetching theme preset:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch theme preset' });
    }
};

/**
 * Create a new theme preset
 * POST /api/settings/theme-presets
 */
export const createPreset = async (req, res) => {
    try {
        const { presetId, name, description, config } = req.body;

        if (!presetId || !name || !config) {
            return res
                .status(400)
                .json({ success: false, error: 'presetId, name, and config are required' });
        }

        // Check for duplicate preset_id
        const { rows: existingRows } = await db.query(
            'SELECT id FROM theme_presets WHERE preset_id = $1',
            [presetId]
        );
        if (existingRows[0]) {
            return res
                .status(409)
                .json({ success: false, error: 'A preset with this ID already exists' });
        }

        // Get next order_index
        const { rows: maxRows } = await db.query(
            'SELECT MAX(order_index) as max_order FROM theme_presets'
        );
        const orderIndex = (maxRows[0]?.max_order ?? -1) + 1;

        const configJson = JSON.stringify(config);
        const version = config.version || '1.0.0';

        const { rows: insertRows } = await db.query(
            'INSERT INTO theme_presets (preset_id, name, description, version, config_json, is_builtin, is_active, order_index) VALUES ($1, $2, $3, $4, $5, 0, 1, $6) RETURNING *',
            [presetId, name, description || '', version, configJson, orderIndex]
        );

        const row = insertRows[0];

        res.status(201).json({
            success: true,
            data: {
                id: row.id,
                presetId: row.preset_id,
                name: row.name,
                description: row.description,
                version: row.version,
                config: JSON.parse(row.config_json),
                isBuiltin: !!row.is_builtin,
                orderIndex: row.order_index,
                createdAt: row.created_at,
                updatedAt: row.updated_at,
            },
            message: 'Theme preset created successfully',
        });
    } catch (error) {
        console.error('Error creating theme preset:', error);
        res.status(500).json({ success: false, error: 'Failed to create theme preset' });
    }
};

/**
 * Update an existing theme preset
 * PUT /api/settings/theme-presets/:presetId
 */
export const updatePreset = async (req, res) => {
    try {
        const { presetId } = req.params;
        const { name, description, config } = req.body;

        const { rows: existingRows } = await db.query(
            'SELECT * FROM theme_presets WHERE preset_id = $1',
            [presetId]
        );
        const existing = existingRows[0];
        if (!existing) {
            return res.status(404).json({ success: false, error: 'Theme preset not found' });
        }

        const updatedName = name || existing.name;
        const updatedDescription = description !== undefined ? description : existing.description;
        const updatedConfig = config ? JSON.stringify(config) : existing.config_json;
        const updatedVersion = config?.version || existing.version;

        await db.query(
            'UPDATE theme_presets SET name = $1, description = $2, version = $3, config_json = $4, updated_at = CURRENT_TIMESTAMP WHERE preset_id = $5',
            [updatedName, updatedDescription, updatedVersion, updatedConfig, presetId]
        );

        const { rows } = await db.query('SELECT * FROM theme_presets WHERE preset_id = $1', [
            presetId,
        ]);
        const row = rows[0];

        res.json({
            success: true,
            data: {
                id: row.id,
                presetId: row.preset_id,
                name: row.name,
                description: row.description,
                version: row.version,
                config: JSON.parse(row.config_json),
                isBuiltin: !!row.is_builtin,
                orderIndex: row.order_index,
                createdAt: row.created_at,
                updatedAt: row.updated_at,
            },
            message: 'Theme preset updated successfully',
        });
    } catch (error) {
        console.error('Error updating theme preset:', error);
        res.status(500).json({ success: false, error: 'Failed to update theme preset' });
    }
};

/**
 * Delete a theme preset (only non-builtin)
 * DELETE /api/settings/theme-presets/:presetId
 */
export const deletePreset = async (req, res) => {
    try {
        const { presetId } = req.params;

        const { rows } = await db.query('SELECT * FROM theme_presets WHERE preset_id = $1', [
            presetId,
        ]);
        const existing = rows[0];
        if (!existing) {
            return res.status(404).json({ success: false, error: 'Theme preset not found' });
        }

        if (existing.is_builtin) {
            return res
                .status(403)
                .json({ success: false, error: 'Cannot delete built-in presets' });
        }

        await db.query('DELETE FROM theme_presets WHERE preset_id = $1', [presetId]);

        res.json({ success: true, message: 'Theme preset deleted successfully' });
    } catch (error) {
        console.error('Error deleting theme preset:', error);
        res.status(500).json({ success: false, error: 'Failed to delete theme preset' });
    }
};

/**
 * Get the active theme preset ID
 * GET /api/settings/theme-presets/active
 */
export const getActivePreset = async (req, res) => {
    try {
        const { rows } = await db.query(
            "SELECT setting_value FROM site_settings WHERE setting_key = 'active_theme_preset_id'"
        );
        const activePresetId = rows[0] ? rows[0].setting_value : 'light';

        res.json({ success: true, data: { activePresetId } });
    } catch (error) {
        console.error('Error fetching active theme preset:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch active theme preset' });
    }
};

/**
 * Set the active theme preset
 * PUT /api/settings/theme-presets/active
 */
export const setActivePreset = async (req, res) => {
    try {
        const { presetId } = req.body;

        if (!presetId) {
            return res.status(400).json({ success: false, error: 'presetId is required' });
        }

        // Verify preset exists
        const { rows: presetRows } = await db.query(
            'SELECT id FROM theme_presets WHERE preset_id = $1',
            [presetId]
        );
        if (!presetRows[0]) {
            return res.status(404).json({ success: false, error: 'Theme preset not found' });
        }

        const userId = req.user?.id || null;
        const { rows: existingRows } = await db.query(
            "SELECT id FROM site_settings WHERE setting_key = 'active_theme_preset_id'"
        );

        if (existingRows[0]) {
            await db.query(
                "UPDATE site_settings SET setting_value = $1, updated_by = $2, updated_at = CURRENT_TIMESTAMP WHERE setting_key = 'active_theme_preset_id'",
                [presetId, userId]
            );
        } else {
            await db.query(
                "INSERT INTO site_settings (setting_key, setting_value, updated_by) VALUES ('active_theme_preset_id', $1, $2)",
                [presetId, userId]
            );
        }

        res.json({
            success: true,
            data: { activePresetId: presetId },
            message: 'Active theme preset updated',
        });
    } catch (error) {
        console.error('Error setting active theme preset:', error);
        res.status(500).json({ success: false, error: 'Failed to set active theme preset' });
    }
};

/**
 * Seed built-in presets (called internally on startup)
 */
export const seedBuiltinPresets = async (presets) => {
    try {
        const { rows } = await db.query(
            'SELECT COUNT(*) as count FROM theme_presets WHERE is_builtin = 1'
        );
        const count = parseInt(rows[0].count);
        if (count > 0) {
            console.log(`Theme presets already seeded (${count} built-in presets found)`);
            return;
        }

        console.log('Seeding/Updating built-in theme presets...');
        const client = await db.connect();
        try {
            await client.query('BEGIN');
            for (let i = 0; i < presets.length; i++) {
                const p = presets[i];
                // Use ON CONFLICT (preset_id) to update existing presets if they are built-in
                await client.query(
                    `INSERT INTO theme_presets (preset_id, name, description, version, config_json, is_builtin, is_active, order_index) 
           VALUES ($1, $2, $3, $4, $5, 1, 1, $6) 
           ON CONFLICT (preset_id) DO UPDATE SET 
             name = EXCLUDED.name,
             description = EXCLUDED.description,
             version = EXCLUDED.version,
             config_json = EXCLUDED.config_json,
             order_index = EXCLUDED.order_index,
             updated_at = CURRENT_TIMESTAMP
           WHERE theme_presets.is_builtin = 1`,
                    [p.id, p.name, p.description || '', p.version || '1.0.0', JSON.stringify(p), i]
                );
            }
            await client.query('COMMIT');
        } catch (txErr) {
            await client.query('ROLLBACK');
            throw txErr;
        } finally {
            client.release();
        }
        console.log(`Processed ${presets.length} built-in theme presets`);
    } catch (error) {
        console.error('Error seeding theme presets:', error && error.stack ? error.stack : error);
    }
};
