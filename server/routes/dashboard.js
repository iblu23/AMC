import express from 'express';
import * as dashboardController from '../controllers/dashboardController.js';
import { authMiddleware, grant, PERMISSIONS, enforceAuth } from '../middleware/auth.js';

const router = express.Router();

/**
 * Authorization for dashboard endpoints.
 * All dashboard data requires admin access.
 */
const authorizeDashboard = [authMiddleware, grant(PERMISSIONS.BOOKINGS_VIEW)];

// GET /api/dashboard/stats - Get dashboard statistics (admin only)
router.get('/stats', authorizeDashboard, enforceAuth, dashboardController.getDashboardStats);

// GET /api/dashboard/revenue - Get revenue report (admin only)
router.get('/revenue', authorizeDashboard, enforceAuth, dashboardController.getRevenueReport);

export default router;
