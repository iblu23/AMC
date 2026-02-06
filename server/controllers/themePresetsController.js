import db from '../config/database.js';

/**
 * Get all theme presets
 * GET /api/settings/theme-presets
 */
export const getAllPresets = (req, res) => {
  try {
    const rows = db.prepare(
      'SELECT id, preset_id, name, description, version, config_json, is_builtin, is_active, order_index, created_at, updated_at FROM theme_presets WHERE is_active = 1 ORDER BY order_index ASC, created_at ASC'
    ).all();

    const presets = rows.map(row => ({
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
export const getPresetById = (req, res) => {
  try {
    const { presetId } = req.params;
    const row = db.prepare(
      'SELECT id, preset_id, name, description, version, config_json, is_builtin, is_active, order_index, created_at, updated_at FROM theme_presets WHERE preset_id = ?'
    ).get(presetId);

    if (!row) {
      return res.status(404).json({ success: false, error: 'Theme preset not found' });
    }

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
export const createPreset = (req, res) => {
  try {
    const { presetId, name, description, config } = req.body;

    if (!presetId || !name || !config) {
      return res.status(400).json({ success: false, error: 'presetId, name, and config are required' });
    }

    // Check for duplicate preset_id
    const existing = db.prepare('SELECT id FROM theme_presets WHERE preset_id = ?').get(presetId);
    if (existing) {
      return res.status(409).json({ success: false, error: 'A preset with this ID already exists' });
    }

    // Get next order_index
    const maxOrder = db.prepare('SELECT MAX(order_index) as max_order FROM theme_presets').get();
    const orderIndex = (maxOrder?.max_order ?? -1) + 1;

    const configJson = JSON.stringify(config);
    const version = config.version || '1.0.0';

    const result = db.prepare(
      'INSERT INTO theme_presets (preset_id, name, description, version, config_json, is_builtin, is_active, order_index) VALUES (?, ?, ?, ?, ?, 0, 1, ?)'
    ).run(presetId, name, description || '', version, configJson, orderIndex);

    const row = db.prepare('SELECT * FROM theme_presets WHERE id = ?').get(result.lastInsertRowid);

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
export const updatePreset = (req, res) => {
  try {
    const { presetId } = req.params;
    const { name, description, config } = req.body;

    const existing = db.prepare('SELECT * FROM theme_presets WHERE preset_id = ?').get(presetId);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Theme preset not found' });
    }

    const updatedName = name || existing.name;
    const updatedDescription = description !== undefined ? description : existing.description;
    const updatedConfig = config ? JSON.stringify(config) : existing.config_json;
    const updatedVersion = config?.version || existing.version;

    db.prepare(
      'UPDATE theme_presets SET name = ?, description = ?, version = ?, config_json = ?, updated_at = CURRENT_TIMESTAMP WHERE preset_id = ?'
    ).run(updatedName, updatedDescription, updatedVersion, updatedConfig, presetId);

    const row = db.prepare('SELECT * FROM theme_presets WHERE preset_id = ?').get(presetId);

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
export const deletePreset = (req, res) => {
  try {
    const { presetId } = req.params;

    const existing = db.prepare('SELECT * FROM theme_presets WHERE preset_id = ?').get(presetId);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Theme preset not found' });
    }

    if (existing.is_builtin) {
      return res.status(403).json({ success: false, error: 'Cannot delete built-in presets' });
    }

    db.prepare('DELETE FROM theme_presets WHERE preset_id = ?').run(presetId);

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
export const getActivePreset = (req, res) => {
  try {
    const row = db.prepare("SELECT setting_value FROM site_settings WHERE setting_key = 'active_theme_preset_id'").get();
    const activePresetId = row ? row.setting_value : 'light';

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
export const setActivePreset = (req, res) => {
  try {
    const { presetId } = req.body;

    if (!presetId) {
      return res.status(400).json({ success: false, error: 'presetId is required' });
    }

    // Verify preset exists
    const preset = db.prepare('SELECT id FROM theme_presets WHERE preset_id = ?').get(presetId);
    if (!preset) {
      return res.status(404).json({ success: false, error: 'Theme preset not found' });
    }

    const userId = req.user?.id || null;
    const existing = db.prepare("SELECT id FROM site_settings WHERE setting_key = 'active_theme_preset_id'").get();

    if (existing) {
      db.prepare(
        "UPDATE site_settings SET setting_value = ?, updated_by = ?, updated_at = CURRENT_TIMESTAMP WHERE setting_key = 'active_theme_preset_id'"
      ).run(presetId, userId);
    } else {
      db.prepare(
        "INSERT INTO site_settings (setting_key, setting_value, updated_by) VALUES ('active_theme_preset_id', ?, ?)"
      ).run(presetId, userId);
    }

    res.json({ success: true, data: { activePresetId: presetId }, message: 'Active theme preset updated' });
  } catch (error) {
    console.error('Error setting active theme preset:', error);
    res.status(500).json({ success: false, error: 'Failed to set active theme preset' });
  }
};

/**
 * Seed built-in presets (called internally on startup)
 */
export const seedBuiltinPresets = (presets) => {
  try {
    const count = db.prepare('SELECT COUNT(*) as count FROM theme_presets WHERE is_builtin = 1').get().count;
    if (count > 0) {
      console.log(`Theme presets already seeded (${count} built-in presets found)`);
      return;
    }

    console.log('Seeding built-in theme presets...');
    const insert = db.prepare(
      'INSERT OR IGNORE INTO theme_presets (preset_id, name, description, version, config_json, is_builtin, is_active, order_index) VALUES (?, ?, ?, ?, ?, 1, 1, ?)'
    );

    const insertMany = db.transaction((items) => {
      for (let i = 0; i < items.length; i++) {
        const p = items[i];
        insert.run(p.id, p.name, p.description || '', p.version || '1.0.0', JSON.stringify(p), i);
      }
    });

    insertMany(presets);
    console.log(`Seeded ${presets.length} built-in theme presets`);
  } catch (error) {
    console.error('Error seeding theme presets:', error.message);
  }
};
