import express from 'express';
import * as specialtiesController from '../controllers/specialtiesController.js';
import { upload } from '../middleware/upload.js';
import { authMiddleware, publicRoute, grant, PERMISSIONS, enforceAuth } from '../middleware/auth.js';

const router = express.Router();

// GET requests are public, mutations require admin access
const authorizePublic = publicRoute;
const authorizeAdmin = [authMiddleware, grant(PERMISSIONS.SETTINGS_MANAGE)];

// GET /api/specialties - Get all active specialties (public)
router.get('/', authorizePublic, enforceAuth, specialtiesController.getAllSpecialties);

// GET /api/specialties/:id - Get single specialty
router.get('/:id', authorizePublic, enforceAuth, specialtiesController.getSpecialty);

// POST /api/specialties - Create specialty (admin only)
router.post('/', authorizeAdmin, enforceAuth, upload.single('image'), specialtiesController.createSpecialty);

// PUT /api/specialties/reorder - Reorder specialties (admin only) — must be before :id
router.put('/reorder', authorizeAdmin, enforceAuth, specialtiesController.reorderSpecialties);

// PUT /api/specialties/:id - Update specialty (admin only)
router.put('/:id', authorizeAdmin, enforceAuth, upload.single('image'), specialtiesController.updateSpecialty);

// DELETE /api/specialties/:id - Delete specialty (admin only)
router.delete('/:id', authorizeAdmin, enforceAuth, specialtiesController.deleteSpecialty);

export default router;
