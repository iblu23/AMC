import express from 'express';
import multer from 'multer';
import * as profilesMediaController from '../controllers/profilesMediaController.js';
import { authMiddleware, grant, PERMISSIONS, enforceAuth } from '../middleware/auth.js';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

const authorizeAdmin = [authMiddleware, grant(PERMISSIONS.CONTENT_MANAGE)];

// GET /api/profiles-media/:entityType/:entityId — get all media for entity
router.get('/:entityType/:entityId', profilesMediaController.getMedia);

// POST /api/profiles-media/:entityType/:entityId/profile — upload profile photo
router.post(
    '/:entityType/:entityId/profile',
    authorizeAdmin,
    enforceAuth,
    upload.single('image'),
    profilesMediaController.uploadProfilePhoto
);

// POST /api/profiles-media/:entityType/:entityId/desc — upload description photos
router.post(
    '/:entityType/:entityId/desc',
    authorizeAdmin,
    enforceAuth,
    upload.array('images', 10),
    profilesMediaController.uploadDescPhotos
);

// PATCH /api/profiles-media/:entityType/:entityId/reorder — reorder desc photos
router.patch(
    '/:entityType/:entityId/reorder',
    authorizeAdmin,
    enforceAuth,
    profilesMediaController.reorderDescPhotos
);

// PATCH /api/profiles-media/:id — update media metadata
router.patch('/:id', authorizeAdmin, enforceAuth, profilesMediaController.updateMedia);

// DELETE /api/profiles-media/:id — delete media
router.delete('/:id', authorizeAdmin, enforceAuth, profilesMediaController.deleteMedia);

export default router;
