import express from 'express';
import * as dataController from '../controllers/dataController.js';
import { publicRoute, authMiddleware, grant, PERMISSIONS, enforceAuth } from '../middleware/auth.js';

const router = express.Router();

/**
 * Authorization functions for data endpoints.
 * GET requests are public, mutations require admin access.
 */
const authorizeGetAllItems = publicRoute;
const authorizeGetItemById = publicRoute;
const authorizeCreateItem = [authMiddleware, grant(PERMISSIONS.ADMIN_MANAGE)];
const authorizeUpdateItem = [authMiddleware, grant(PERMISSIONS.ADMIN_MANAGE)];
const authorizeDeleteItem = [authMiddleware, grant(PERMISSIONS.ADMIN_MANAGE)];

// GET /api/data - Get all items
router.get('/', authorizeGetAllItems, enforceAuth, dataController.getAllItems);

// GET /api/data/:id - Get single item
router.get('/:id', authorizeGetItemById, enforceAuth, dataController.getItemById);

// POST /api/data - Create new item
router.post('/', authorizeCreateItem, enforceAuth, dataController.createItem);

// PUT /api/data/:id - Update item
router.put('/:id', authorizeUpdateItem, enforceAuth, dataController.updateItem);

// DELETE /api/data/:id - Delete item
router.delete('/:id', authorizeDeleteItem, enforceAuth, dataController.deleteItem);

export default router;
