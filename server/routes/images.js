import express from 'express';
import * as imagesController from '../controllers/imagesController.js';
import { upload } from '../middleware/upload.js';
import { authMiddleware, publicRoute, grant, PERMISSIONS, enforceAuth } from '../middleware/auth.js';

const router = express.Router();

/**
 * Authorization functions for image endpoints.
 * GET requests are public, mutations require admin access.
 */
const authorizeGetAllImages = publicRoute;
const authorizeGetCategories = publicRoute;
const authorizeUploadImage = [authMiddleware, grant(PERMISSIONS.IMAGES_MANAGE)];
const authorizeUploadMultipleImages = [authMiddleware, grant(PERMISSIONS.IMAGES_MANAGE)];
const authorizeUpdateImage = [authMiddleware, grant(PERMISSIONS.IMAGES_MANAGE)];
const authorizeDeleteImage = [authMiddleware, grant(PERMISSIONS.IMAGES_MANAGE)];

// GET /api/images - Get all images
router.get('/', authorizeGetAllImages, enforceAuth, imagesController.getAllImages);

// GET /api/images/categories - Get all image categories
router.get('/categories', authorizeGetCategories, enforceAuth, imagesController.getCategories);

// POST /api/images/upload - Upload single image (admin only)
router.post('/upload', authorizeUploadImage, enforceAuth, upload.single('image'), imagesController.uploadImage);

// POST /api/images/upload-multiple - Upload multiple images (admin only)
router.post('/upload-multiple', authorizeUploadMultipleImages, enforceAuth, upload.array('images', 10), imagesController.uploadMultipleImages);

// PUT /api/images/:id - Update image metadata (admin only)
router.put('/:id', authorizeUpdateImage, enforceAuth, imagesController.updateImage);

// DELETE /api/images/:id - Delete image (admin only)
router.delete('/:id', authorizeDeleteImage, enforceAuth, imagesController.deleteImage);

export default router;
