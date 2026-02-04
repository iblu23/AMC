import express from 'express';
import * as apiController from '../controllers/apiController.js';
import { publicRoute, enforceAuth } from '../middleware/auth.js';

// Route imports
import authRoutes from './auth.js';
import staffRoutes from './staff.js';
import newsRoutes from './news.js';
import imagesRoutes from './images.js';
import servicesRoutes from './services.js';
import bookingsRoutes from './bookings.js';
import paymentsRoutes from './payments.js';
import contactRoutes from './contact.js';
import dataRoutes from './data.js';

const router = express.Router();

/**
 * Authorization for API info endpoint.
 */
const authorizeGetApiInfo = publicRoute;

// Mount sub-routes
router.use('/auth', authRoutes);
router.use('/staff', staffRoutes);
router.use('/news', newsRoutes);
router.use('/images', imagesRoutes);
router.use('/services', servicesRoutes);
router.use('/bookings', bookingsRoutes);
router.use('/payments', paymentsRoutes);
router.use('/contact', contactRoutes);
router.use('/data', dataRoutes);

// API info endpoint
router.get('/', authorizeGetApiInfo, enforceAuth, apiController.getApiInfo);

export default router;
