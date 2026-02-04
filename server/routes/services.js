import express from 'express';
import * as servicesController from '../controllers/servicesController.js';
import { upload } from '../middleware/upload.js';
import { authMiddleware, publicRoute, grant, PERMISSIONS, enforceAuth } from '../middleware/auth.js';

const router = express.Router();

/**
 * Authorization functions for service endpoints.
 * GET requests are public, mutations require admin access.
 */
const authorizeGetAllServices = publicRoute;
const authorizeGetCategories = publicRoute;
const authorizeGetServiceBySlug = publicRoute;
const authorizeCreateService = [authMiddleware, grant(PERMISSIONS.SERVICES_MANAGE)];
const authorizeUpdateService = [authMiddleware, grant(PERMISSIONS.SERVICES_MANAGE)];
const authorizeDeleteService = [authMiddleware, grant(PERMISSIONS.SERVICES_MANAGE)];

// GET /api/services - Get all services
router.get('/', authorizeGetAllServices, enforceAuth, servicesController.getAllServices);

// GET /api/services/categories - Get service categories
router.get('/categories', authorizeGetCategories, enforceAuth, servicesController.getCategories);

// GET /api/services/:slug - Get single service
router.get('/:slug', authorizeGetServiceBySlug, enforceAuth, servicesController.getServiceBySlug);

// POST /api/services - Create service (admin only)
router.post('/', authorizeCreateService, enforceAuth, upload.single('image'), servicesController.createService);

// PUT /api/services/:id - Update service (admin only)
router.put('/:id', authorizeUpdateService, enforceAuth, upload.single('image'), servicesController.updateService);

// DELETE /api/services/:id - Delete service (admin only)
router.delete('/:id', authorizeDeleteService, enforceAuth, servicesController.deleteService);

export default router;
