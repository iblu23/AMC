import express from 'express';
import * as gallerySectionsController from '../controllers/gallerySectionsController.js';
import { upload } from '../middleware/upload.js';
import { authMiddleware, publicRoute, grant, PERMISSIONS, enforceAuth } from '../middleware/auth.js';

const router = express.Router();

/**
 * Authorization for gallery section endpoints.
 * GET requests are public, mutations require admin access.
 */
const authorizePublic = publicRoute;
const authorizeManage = [authMiddleware, grant(PERMISSIONS.IMAGES_MANAGE)];

// GET /api/gallery-sections - Get all sections with photo counts (public)
router.get('/', authorizePublic, enforceAuth, gallerySectionsController.getAllSections);

// GET /api/gallery-sections/photos/all - Get photos for all active sections (public, batched)
router.get('/photos/all', authorizePublic, enforceAuth, gallerySectionsController.getAllSectionPhotos);

// POST /api/gallery-sections - Create new section (admin only)
router.post('/', authorizeManage, enforceAuth, gallerySectionsController.createSection);

// GET /api/gallery-sections/:sectionKey - Get section with all photos (public)
router.get('/:sectionKey', authorizePublic, enforceAuth, gallerySectionsController.getSection);

// GET /api/gallery-sections/:sectionKey/photos - Get photos for a section (public)
router.get('/:sectionKey/photos', authorizePublic, enforceAuth, gallerySectionsController.getSectionPhotos);

// PUT /api/gallery-sections/:sectionKey - Update section metadata (admin only)
router.put('/:sectionKey', authorizeManage, enforceAuth, gallerySectionsController.updateSection);

// POST /api/gallery-sections/:sectionKey/photos - Upload photos to section (admin only)
router.post('/:sectionKey/photos', authorizeManage, enforceAuth, upload.array('images', 10), gallerySectionsController.uploadSectionPhotos);

// PUT /api/gallery-sections/:sectionKey/photos/:photoId - Update photo metadata (admin only)
router.put('/:sectionKey/photos/:photoId', authorizeManage, enforceAuth, gallerySectionsController.updateSectionPhoto);

// DELETE /api/gallery-sections/:sectionKey/photos/:photoId - Delete photo (admin only)
router.delete('/:sectionKey/photos/:photoId', authorizeManage, enforceAuth, gallerySectionsController.deleteSectionPhoto);

// PATCH /api/gallery-sections/:sectionKey/photos/reorder - Reorder photos (admin only)
router.patch('/:sectionKey/photos/reorder', authorizeManage, enforceAuth, gallerySectionsController.reorderSectionPhotos);

export default router;
