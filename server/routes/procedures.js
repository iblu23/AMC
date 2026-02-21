import express from 'express';
import * as proceduresController from '../controllers/proceduresController.js';
import * as stepsController from '../controllers/procedureStepsController.js';
import { upload } from '../middleware/upload.js';
import {
    authMiddleware,
    publicRoute,
    grant,
    PERMISSIONS,
    enforceAuth,
} from '../middleware/auth.js';

const router = express.Router();
const authorizeCreate = [authMiddleware, grant(PERMISSIONS.SERVICES_MANAGE)];
const authorizeUpdate = [authMiddleware, grant(PERMISSIONS.SERVICES_MANAGE)];
const authorizeBulkPrice = [authMiddleware, grant(PERMISSIONS.SERVICES_MANAGE)];
const authorizeAssignStaff = [authMiddleware, grant(PERMISSIONS.SERVICES_MANAGE)];
const authorizeDelete = [authMiddleware, grant(PERMISSIONS.SERVICES_MANAGE)];
const authorizeGetOne = [publicRoute];
const authorizeGetPriceHistory = [publicRoute];

// GET /api/procedures - Get all procedures
router.get('/', proceduresController.getAllProcedures);

// GET /api/procedures/categories - Get procedure categories
router.get('/categories', proceduresController.getCategories);

// GET /api/procedures/price-list - Get price list for frontend
router.get('/price-list', proceduresController.getPriceList);

// GET /api/procedures/featured - Get featured procedures for homepage
router.get('/featured', proceduresController.getFeaturedProcedures);

// PATCH /api/procedures/bulk-price-update - Bulk update prices (admin only)
router.patch(
    '/bulk-price-update',
    authorizeBulkPrice,
    enforceAuth,
    proceduresController.bulkPriceUpdate
);

// DELETE /api/procedures/bulk - Bulk delete procedures (admin only)
router.delete('/bulk', authorizeDelete, enforceAuth, proceduresController.bulkDeleteProcedures);

// DELETE /api/procedures/categories/:category - Delete category (admin only)
router.delete(
    '/categories/:category',
    authorizeDelete,
    enforceAuth,
    proceduresController.deleteCategory
);

// ---- Procedure Steps Routes ----

// GET /api/procedures/:procedureId/steps - Get all steps for a procedure
router.get('/:procedureId/steps', stepsController.getSteps);

// POST /api/procedures/:procedureId/steps - Create a step (admin only)
router.post(
    '/:procedureId/steps',
    authorizeCreate,
    enforceAuth,
    upload.single('image'),
    stepsController.createStep
);

// PUT /api/procedures/:procedureId/steps/bulk - Bulk save steps (admin only)
router.put('/:procedureId/steps/bulk', authorizeUpdate, enforceAuth, stepsController.bulkSaveSteps);

// PATCH /api/procedures/:procedureId/steps/reorder - Reorder steps (admin only)
router.patch(
    '/:procedureId/steps/reorder',
    authorizeUpdate,
    enforceAuth,
    stepsController.reorderSteps
);

// PUT /api/procedures/:procedureId/steps/:stepId - Update a step (admin only)
router.put(
    '/:procedureId/steps/:stepId',
    authorizeUpdate,
    enforceAuth,
    upload.single('image'),
    stepsController.updateStep
);

// DELETE /api/procedures/:procedureId/steps/:stepId - Delete a step (admin only)
router.delete(
    '/:procedureId/steps/:stepId',
    authorizeDelete,
    enforceAuth,
    stepsController.deleteStep
);

// GET /api/procedures/:slugOrId - Get single procedure
router.get('/:slugOrId', authorizeGetOne, enforceAuth, proceduresController.getProcedure);

// GET /api/procedures/:id/price-history - Get procedure price history
router.get(
    '/:id/price-history',
    authorizeGetPriceHistory,
    enforceAuth,
    proceduresController.getPriceHistory
);

// POST /api/procedures - Create procedure (admin only)
router.post(
    '/',
    authorizeCreate,
    enforceAuth,
    upload.single('image'),
    proceduresController.createProcedure
);

// PUT /api/procedures/:id - Update procedure (admin only)
router.put(
    '/:id',
    authorizeUpdate,
    enforceAuth,
    upload.single('image'),
    proceduresController.updateProcedure
);

// PATCH /api/procedures/:id/assign-staff - Assign staff to procedure (admin only)
router.patch(
    '/:id/assign-staff',
    authorizeAssignStaff,
    enforceAuth,
    proceduresController.assignStaff
);

// POST /api/procedures/:id/upload-icon - Upload procedure icon (admin only)
router.post(
    '/:id/upload-icon',
    authorizeUpdate,
    enforceAuth,
    upload.single('icon'),
    proceduresController.uploadIcon
);

// POST /api/procedures/:id/upload-card-photo - Upload procedure card photo (admin only)
router.post(
    '/:id/upload-card-photo',
    authorizeUpdate,
    enforceAuth,
    upload.single('image'),
    proceduresController.uploadCardPhoto
);

// DELETE /api/procedures/:id - Delete procedure (admin only)
router.delete('/:id', authorizeDelete, enforceAuth, proceduresController.deleteProcedure);

export default router;
