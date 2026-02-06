import express from 'express';
import * as settingsController from '../controllers/settingsController.js';
import * as themePresetsController from '../controllers/themePresetsController.js';
import { authMiddleware, publicRoute, grant, PERMISSIONS, enforceAuth } from '../middleware/auth.js';

const router = express.Router();

/**
 * Authorization for settings endpoints.
 * GET is public (frontend needs to load fonts/themes), mutations require admin.
 */
const authorizeGet = publicRoute;
const authorizeMutate = [authMiddleware, grant(PERMISSIONS.SERVICES_MANAGE)];

// ── Font Settings ──
router.get('/fonts', authorizeGet, enforceAuth, settingsController.getFontSettings);
router.put('/fonts', authorizeMutate, enforceAuth, settingsController.updateFontSettings);
router.post('/fonts/reset', authorizeMutate, enforceAuth, settingsController.resetFontSettings);

// ── Theme Presets ──
// Active preset must be registered BEFORE the :presetId param route
router.get('/theme-presets/active', authorizeGet, enforceAuth, themePresetsController.getActivePreset);
router.put('/theme-presets/active', authorizeMutate, enforceAuth, themePresetsController.setActivePreset);

router.get('/theme-presets', authorizeGet, enforceAuth, themePresetsController.getAllPresets);
router.get('/theme-presets/:presetId', authorizeGet, enforceAuth, themePresetsController.getPresetById);
router.post('/theme-presets', authorizeMutate, enforceAuth, themePresetsController.createPreset);
router.put('/theme-presets/:presetId', authorizeMutate, enforceAuth, themePresetsController.updatePreset);
router.delete('/theme-presets/:presetId', authorizeMutate, enforceAuth, themePresetsController.deletePreset);

export default router;
