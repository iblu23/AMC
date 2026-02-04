import express from 'express';
import * as imagesController from '../controllers/imagesController.js';
import { upload } from '../middleware/upload.js';
import { authMiddleware, adminOnly, publicRoute } from '../middleware/auth.js';

const router = express.Router();

/**
 * Authorization functions for image endpoints.
 * GET requests are public, mutations require admin access.
 */
const authorizeGetAllImages = publicRoute;
const authorizeGetCategories = publicRoute;
const authorizeUploadImage = [authMiddleware, adminOnly];
const authorizeUploadMultipleImages = [authMiddleware, adminOnly];
const authorizeUpdateImage = [authMiddleware, adminOnly];
const authorizeDeleteImage = [authMiddleware, adminOnly];

// GET /api/images - Get all images
router.get('/', authorizeGetAllImages, imagesController.getAllImages);

// GET /api/images/categories - Get all image categories
router.get('/categories', authorizeGetCategories, imagesController.getCategories);

// POST /api/images/upload - Upload single image (admin only)
router.post('/upload', authorizeUploadImage, upload.single('image'), imagesController.uploadImage);

// POST /api/images/upload-multiple - Upload multiple images (admin only)
router.post('/upload-multiple', authorizeUploadMultipleImages, upload.array('images', 10), imagesController.uploadMultipleImages);

// PUT /api/images/:id - Update image metadata (admin only)
router.put('/:id', authorizeUpdateImage, imagesController.updateImage);

// DELETE /api/images/:id - Delete image (admin only)
router.delete('/:id', authorizeDeleteImage, imagesController.deleteImage);

export default router;
