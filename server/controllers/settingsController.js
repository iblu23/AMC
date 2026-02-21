import db from '../config/database.js';

/**
 * Default font configuration
 * Matches src/config/fonts.ts — keep in sync
 */
const DEFAULT_FONT_CONFIG = {
    headingFont: 'Playfair Display',
    bodyFont: 'Open Sans',
    accentFont: 'Cormorant',
    headingWeight: '600',
    bodyWeight: '400',
    headingLineHeight: '1.2',
    bodyLineHeight: '1.6',
    baseFontSize: '16',
    scaleRatio: '1.25',
    googleFontsUrl:
        'https://fonts.googleapis.com/css2?family=Playfair+Display:wght@300;400;500;600;700&family=Open+Sans:wght@300;400;500;600;700&family=Cormorant:wght@300;400;500;600;700&display=swap',
};

/**
 * Get font settings
 * GET /api/settings/fonts
 */
export const getFontSettings = async (req, res) => {
    // Defensive: ensure DB is available
    if (!db || typeof db.query !== 'function') {
        console.error('Database not initialized');
        return res.status(500).json({
            success: false,
            error: 'Database not available',
            data: DEFAULT_FONT_CONFIG,
        });
    }

    try {
        let rows;
        try {
            const result = await db.query(
                "SELECT setting_value FROM site_settings WHERE setting_key = 'font_config'"
            );
            rows = result.rows;
        } catch (dbError) {
            console.error('Database query failed:', dbError.message);
            return res.status(500).json({
                success: false,
                error: 'Database query failed',
                data: DEFAULT_FONT_CONFIG,
            });
        }

        if (rows[0]) {
            try {
                const config = JSON.parse(rows[0].setting_value);
                return res.json({ success: true, data: config });
            } catch (parseError) {
                console.error('Failed to parse font config:', parseError.message);
                return res.json({ success: true, data: DEFAULT_FONT_CONFIG });
            }
        }

        return res.json({ success: true, data: DEFAULT_FONT_CONFIG });
    } catch (error) {
        console.error('Error fetching font settings:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch font settings',
            data: DEFAULT_FONT_CONFIG,
        });
    }
};

/**
 * Update font settings
 * PUT /api/settings/fonts
 */
export const updateFontSettings = async (req, res) => {
    try {
        const config = req.body;

        if (!config || typeof config !== 'object') {
            return res.status(400).json({ success: false, error: 'Invalid font configuration' });
        }

        // Merge with defaults to ensure all keys exist
        const merged = { ...DEFAULT_FONT_CONFIG, ...config };
        const value = JSON.stringify(merged);
        const userId = req.user?.id || null;

        const { rows } = await db.query(
            "SELECT id FROM site_settings WHERE setting_key = 'font_config'"
        );

        if (rows[0]) {
            await db.query(
                "UPDATE site_settings SET setting_value = $1, updated_by = $2, updated_at = CURRENT_TIMESTAMP WHERE setting_key = 'font_config'",
                [value, userId]
            );
        } else {
            await db.query(
                "INSERT INTO site_settings (setting_key, setting_value, updated_by) VALUES ('font_config', $1, $2)",
                [value, userId]
            );
        }

        res.json({ success: true, data: merged, message: 'Font settings updated successfully' });
    } catch (error) {
        console.error('Error updating font settings:', error);
        res.status(500).json({ success: false, error: 'Failed to update font settings' });
    }
};

/**
 * Reset font settings to defaults
 * POST /api/settings/fonts/reset
 */
export const resetFontSettings = async (req, res) => {
    try {
        const userId = req.user?.id || null;
        const value = JSON.stringify(DEFAULT_FONT_CONFIG);

        const { rows } = await db.query(
            "SELECT id FROM site_settings WHERE setting_key = 'font_config'"
        );

        if (rows[0]) {
            await db.query(
                "UPDATE site_settings SET setting_value = $1, updated_by = $2, updated_at = CURRENT_TIMESTAMP WHERE setting_key = 'font_config'",
                [value, userId]
            );
        } else {
            await db.query(
                "INSERT INTO site_settings (setting_key, setting_value, updated_by) VALUES ('font_config', $1, $2)",
                [value, userId]
            );
        }

        res.json({
            success: true,
            data: DEFAULT_FONT_CONFIG,
            message: 'Font settings reset to defaults',
        });
    } catch (error) {
        console.error('Error resetting font settings:', error);
        res.status(500).json({ success: false, error: 'Failed to reset font settings' });
    }
};
