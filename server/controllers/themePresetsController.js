/**
 * Theme Presets Controller
 *
 * Returns built-in theme preset metadata. Presets are defined client-side
 * in src/data/themePresets.ts; this endpoint exists so that stale cached
 * frontend bundles (which still fetch /api/settings/theme-presets) receive
 * a valid 200 response instead of a 404.
 */

// Minimal preset list — enough to satisfy legacy frontend contracts
const BUILTIN_PRESETS = [
    {
        preset_id: 'light',
        name: 'Light',
        description: 'Warm, elegant light theme',
        is_builtin: true,
    },
    { preset_id: 'dark', name: 'Dark', description: 'Sophisticated dark theme', is_builtin: true },
    {
        preset_id: 'midnight',
        name: 'Midnight',
        description: 'Deep blue-black theme',
        is_builtin: true,
    },
    {
        preset_id: 'cyberpunk',
        name: 'Cyberpunk',
        description: 'Neon-infused dark theme',
        is_builtin: true,
    },
    {
        preset_id: 'royal-wellness',
        name: 'Royal Wellness',
        description: 'Premium plum & champagne aesthetic',
        is_builtin: true,
    },
    {
        preset_id: 'clinical-calm',
        name: 'Clinical Calm',
        description: 'Approachable lavender & parchment',
        is_builtin: true,
    },
    {
        preset_id: 'digital-health',
        name: 'Digital Health',
        description: 'Tech-forward violet & greige',
        is_builtin: true,
    },
    {
        preset_id: 'holistic-earth',
        name: 'Holistic Earth',
        description: 'Earthy eggplant & desert sand',
        is_builtin: true,
    },
    {
        preset_id: 'velvet-suite',
        name: 'The Velvet Suite',
        description: 'Ultra-premium midnight fig & silk chiffon',
        is_builtin: true,
    },
    {
        preset_id: 'amethyst-alabaster',
        name: 'Amethyst & Alabaster',
        description: 'Ethereal spa-med translucency',
        is_builtin: true,
    },
    {
        preset_id: 'obsidian-orchid',
        name: 'Obsidian Orchid',
        description: 'Dark luxe orchid & obsidian',
        is_builtin: true,
    },
    {
        preset_id: 'imperial-wellness',
        name: 'Imperial Wellness',
        description: 'Regal purple & gold',
        is_builtin: true,
    },
    {
        preset_id: 'gilded-orchid',
        name: 'Gilded Orchid',
        description: 'Opulent gold & deep orchid',
        is_builtin: true,
    },
    {
        preset_id: 'ethereal-sanctuary',
        name: 'Ethereal Sanctuary',
        description: 'Soft ethereal pastels',
        is_builtin: true,
    },
    {
        preset_id: 'night-clinic',
        name: 'Night Clinic',
        description: 'Sleek dark clinical aesthetic',
        is_builtin: true,
    },
    {
        preset_id: 'imperial-silk',
        name: 'Imperial Silk',
        description: 'Rich silk & imperial tones',
        is_builtin: true,
    },
];

export async function getThemePresets(_req, res) {
    try {
        res.json({ success: true, data: BUILTIN_PRESETS });
    } catch (error) {
        console.error('Error fetching theme presets:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch theme presets' });
    }
}

export async function getActiveThemePreset(_req, res) {
    try {
        res.json({ success: true, data: { preset_id: 'royal-wellness' } });
    } catch (error) {
        console.error('Error fetching active theme preset:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch active preset' });
    }
}

export async function setActiveThemePreset(req, res) {
    try {
        const { preset_id } = req.body || {};
        res.json({ success: true, data: { preset_id: preset_id || 'royal-wellness' } });
    } catch (error) {
        console.error('Error setting active theme preset:', error);
        res.status(500).json({ success: false, error: 'Failed to set active preset' });
    }
}
