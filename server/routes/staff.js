import express from 'express';
import * as staffController from '../controllers/staffController.js';
import { upload } from '../middleware/upload.js';
import { authMiddleware, publicRoute, grant, PERMISSIONS, enforceAuth } from '../middleware/auth.js';

const router = express.Router();

/**
 * Authorization functions for staff endpoints.
 * GET requests are public, mutations require admin access.
 */
const authorizeGetAllStaff = publicRoute;
const authorizeGetStaffById = publicRoute;
const authorizeCreateStaff = [authMiddleware, grant(PERMISSIONS.STAFF_MANAGE)];
const authorizeUpdateStaff = [authMiddleware, grant(PERMISSIONS.STAFF_MANAGE)];
const authorizeDeleteStaff = [authMiddleware, grant(PERMISSIONS.STAFF_MANAGE)];

// GET /api/staff - Get all staff members
router.get('/', authorizeGetAllStaff, enforceAuth, staffController.getAllStaff);

// GET /api/staff/:id - Get single staff member
router.get('/:id', authorizeGetStaffById, enforceAuth, staffController.getStaffById);

// POST /api/staff - Create staff member (admin only)
router.post('/', authorizeCreateStaff, enforceAuth, upload.single('image'), staffController.createStaff);

// PUT /api/staff/:id - Update staff member (admin only)
router.put('/:id', authorizeUpdateStaff, enforceAuth, upload.single('image'), staffController.updateStaff);

// DELETE /api/staff/:id - Delete staff member (admin only)
router.delete('/:id', authorizeDeleteStaff, enforceAuth, staffController.deleteStaff);

export default router;
