import express from 'express';
import multer from 'multer';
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
import { authenticateToken, requireAdmin } from '../middleware/auth.js';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

// Public routes
router.get('/', getAllCategories);
router.get('/:id', getCategory);

// Admin routes
router.post('/', authenticateToken, requireAdmin, createCategory);
router.put('/:id', authenticateToken, requireAdmin, updateCategory);
router.delete('/:id', authenticateToken, requireAdmin, deleteCategory);

// Image upload routes
router.post(
    '/:id/icon',
    authenticateToken,
    requireAdmin,
    upload.single('icon'),
    uploadCategoryIcon
);
router.post(
    '/:id/background',
    authenticateToken,
    requireAdmin,
    upload.single('background'),
    uploadCategoryBackground
);
router.delete('/:id/icon', authenticateToken, requireAdmin, deleteCategoryIcon);
router.delete('/:id/background', authenticateToken, requireAdmin, deleteCategoryBackground);

export default router;
