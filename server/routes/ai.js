import express from 'express';
import * as aiFormController from '../controllers/aiFormController.js';
import { authMiddleware, grant, PERMISSIONS, enforceAuth } from '../middleware/auth.js';

const router = express.Router();

const authorizeAdmin = [authMiddleware, grant(PERMISSIONS.SETTINGS_MANAGE)];

// GET /api/ai/form-schemas — public schema info
router.get('/form-schemas', aiFormController.getFormSchemas);

// POST /api/ai/fill-form — admin only, fill a single form
router.post('/fill-form', authorizeAdmin, enforceAuth, aiFormController.fillForm);

// POST /api/ai/fill-form-multilingual — admin only, fill form in PL/EN/DE
router.post(
    '/fill-form-multilingual',
    authorizeAdmin,
    enforceAuth,
    aiFormController.fillFormMultilingual
);

export default router;
