import express from 'express';
import * as sectionBackgroundsController from '../controllers/sectionBackgroundsController.js';
import { upload } from '../middleware/upload.js';
import { authMiddleware, publicRoute, grant, PERMISSIONS, enforceAuth } from '../middleware/auth.js';

const router = express.Router();

const authorizePublic = publicRoute;
const authorizeManage = [authMiddleware, grant(PERMISSIONS.IMAGES_MANAGE)];

// GET /api/section-backgrounds - Get all backgrounds (public)
router.get('/', authorizePublic, enforceAuth, sectionBackgroundsController.getAllBackgrounds);

// GET /api/section-backgrounds/:pageKey - Get background for a page (public)
router.get('/:pageKey', authorizePublic, enforceAuth, sectionBackgroundsController.getBackground);

// POST /api/section-backgrounds/:pageKey - Upload/replace background (admin only)
router.post('/:pageKey', authorizeManage, enforceAuth, upload.single('image'), sectionBackgroundsController.uploadBackground);

// DELETE /api/section-backgrounds/:pageKey - Delete background (admin only)
router.delete('/:pageKey', authorizeManage, enforceAuth, sectionBackgroundsController.deleteBackground);

export default router;
