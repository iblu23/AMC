import express from 'express';
import * as dataController from '../controllers/dataController.js';
import { publicRoute, authMiddleware } from '../middleware/auth.js';

const router = express.Router();

/**
 * Authorization functions for data endpoints.
 * GET requests are public, mutations require authentication.
 */
const authorizeGetAllItems = publicRoute;
const authorizeGetItemById = publicRoute;
const authorizeCreateItem = authMiddleware;
const authorizeUpdateItem = authMiddleware;
const authorizeDeleteItem = authMiddleware;

// GET /api/data - Get all items
router.get('/', authorizeGetAllItems, dataController.getAllItems);

// GET /api/data/:id - Get single item
router.get('/:id', authorizeGetItemById, dataController.getItemById);

// POST /api/data - Create new item
router.post('/', authorizeCreateItem, dataController.createItem);

// PUT /api/data/:id - Update item
router.put('/:id', authorizeUpdateItem, dataController.updateItem);

// DELETE /api/data/:id - Delete item
router.delete('/:id', authorizeDeleteItem, dataController.deleteItem);

export default router;
