import express from 'express';
import * as settingsController from '../controllers/settingsController.js';
import * as themePresetsController from '../controllers/themePresetsController.js';
import {
    authMiddleware,
    publicRoute,
    grant,
    PERMISSIONS,
    enforceAuth,
} from '../middleware/auth.js';

const router = express.Router();

/**
 * Authorization for settings endpoints.
 * GET is public (frontend needs to load fonts), mutations require admin.
 */
const authorizeGet = publicRoute;
const authorizeMutate = [authMiddleware, grant(PERMISSIONS.SERVICES_MANAGE)];

// ── Font Settings ──
router.get('/fonts', authorizeGet, enforceAuth, settingsController.getFontSettings);
router.put('/fonts', authorizeMutate, enforceAuth, settingsController.updateFontSettings);
router.post('/fonts/reset', authorizeMutate, enforceAuth, settingsController.resetFontSettings);

// ── Theme Presets (backward-compat for cached frontend bundles) ──
router.get('/theme-presets', authorizeGet, enforceAuth, themePresetsController.getThemePresets);
router.get(
    '/theme-presets/active',
    authorizeGet,
    enforceAuth,
    themePresetsController.getActiveThemePreset
);
router.put(
    '/theme-presets/active',
    authorizeMutate,
    enforceAuth,
    themePresetsController.setActiveThemePreset
);

export default router;
