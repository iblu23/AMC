import express from 'express';
import { authMiddleware, adminOnly, publicRoute } from '../middleware/auth.js';
import {
    getTranslations,
    getBatchTranslations,
    saveTranslations,
    autoTranslate,
    deleteTranslations,
    getTranslatableFields,
} from '../controllers/translationsController.js';

const router = express.Router();

// Public routes
router.get('/config', publicRoute, getTranslatableFields);
router.get('/:entityType/:entityId', publicRoute, getTranslations);
router.post('/batch', publicRoute, getBatchTranslations);

// Admin routes
router.put('/:entityType/:entityId', authMiddleware, adminOnly, saveTranslations);
router.post('/auto-translate', authMiddleware, adminOnly, autoTranslate);
router.delete('/:entityType/:entityId', authMiddleware, adminOnly, deleteTranslations);

export default router;
