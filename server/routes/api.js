import express from 'express';
import * as apiController from '../controllers/apiController.js';
import { publicRoute } from '../middleware/auth.js';
import contactRoutes from './contact.js';
import dataRoutes from './data.js';

const router = express.Router();

/**
 * Authorization for API info endpoint.
 */
const authorizeGetApiInfo = publicRoute;

// Mount route modules
router.use('/contact', contactRoutes);
router.use('/data', dataRoutes);

// API info endpoint
router.get('/', authorizeGetApiInfo, apiController.getApiInfo);

export default router;
