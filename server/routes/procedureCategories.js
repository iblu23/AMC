import express from 'express';
import {
    getAllCategories,
    getCategory,
    createCategory,
    updateCategory,
    deleteCategory,
    uploadCategoryIcon,
    uploadCategoryBackground,
    deleteCategoryIcon,
    deleteCategoryBackground,
} from '../controllers/procedureCategoriesController.js';
import { authMiddleware, adminOnly, publicRoute, enforceAuth } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';

const router = express.Router();

// Public routes
router.get('/', publicRoute, enforceAuth, getAllCategories);
router.get('/:id', publicRoute, enforceAuth, getCategory);

// Admin routes
router.post('/', authMiddleware, adminOnly, enforceAuth, createCategory);
router.put('/:id', authMiddleware, adminOnly, enforceAuth, updateCategory);
router.delete('/:id', authMiddleware, adminOnly, enforceAuth, deleteCategory);

// Image upload routes
router.post(
    '/:id/icon',
    authMiddleware,
    adminOnly,
    enforceAuth,
    upload.single('icon'),
    uploadCategoryIcon
);
router.post(
    '/:id/background',
    authMiddleware,
    adminOnly,
    enforceAuth,
    upload.single('background'),
    uploadCategoryBackground
);
router.delete('/:id/icon', authMiddleware, adminOnly, enforceAuth, deleteCategoryIcon);
router.delete('/:id/background', authMiddleware, adminOnly, enforceAuth, deleteCategoryBackground);

export default router;
