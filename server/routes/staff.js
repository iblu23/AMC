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
const authorizeGetAvailableStaff = publicRoute;
const authorizeGetCalendar = publicRoute;
const authorizeGetAvailableSlots = publicRoute;
const authorizeGetAvailableDates = publicRoute;
const authorizeCreateStaff = [authMiddleware, grant(PERMISSIONS.STAFF_MANAGE)];
const authorizeUpdateStaff = [authMiddleware, grant(PERMISSIONS.STAFF_MANAGE)];
const authorizeUpdateConsultationStatus = [authMiddleware, grant(PERMISSIONS.STAFF_MANAGE)];
const authorizeUpdateCalendar = [authMiddleware, grant(PERMISSIONS.STAFF_MANAGE)];
const authorizeManageBlockedTimes = [authMiddleware, grant(PERMISSIONS.STAFF_MANAGE)];
const authorizeDeleteStaff = [authMiddleware, grant(PERMISSIONS.STAFF_MANAGE)];

// GET /api/staff - Get all staff members
router.get('/', authorizeGetAllStaff, enforceAuth, staffController.getAllStaff);

// GET /api/staff/available - Get available staff for consultation
router.get('/available', authorizeGetAvailableStaff, enforceAuth, staffController.getAvailableStaff);

// GET /api/staff/available-at - Get available staff for specific date/time
router.get('/available-at', authorizeGetAvailableStaff, enforceAuth, staffController.getAvailableStaffAt);

// GET /api/staff/:id - Get single staff member
router.get('/:id', authorizeGetStaffById, enforceAuth, staffController.getStaffById);

// GET /api/staff/:id/calendar - Get staff calendar availability
router.get('/:id/calendar', authorizeGetCalendar, enforceAuth, staffController.getStaffCalendar);

// GET /api/staff/:id/available-slots - Get available time slots for a date
router.get('/:id/available-slots', authorizeGetAvailableSlots, enforceAuth, staffController.getStaffAvailableSlots);

// GET /api/staff/:id/available-dates - Get dates with availability
router.get('/:id/available-dates', authorizeGetAvailableDates, enforceAuth, staffController.getStaffAvailableDates);

// POST /api/staff - Create staff member (admin only)
router.post('/', authorizeCreateStaff, enforceAuth, upload.single('image'), staffController.createStaff);

// POST /api/staff/:id/blocked-times - Add blocked time period (admin only)
router.post('/:id/blocked-times', authorizeManageBlockedTimes, enforceAuth, staffController.addBlockedTime);

// PUT /api/staff/:id - Update staff member (admin only)
router.put('/:id', authorizeUpdateStaff, enforceAuth, upload.single('image'), staffController.updateStaff);

// PATCH /api/staff/:id/consultation-status - Update consultation status (admin only)
router.patch('/:id/consultation-status', authorizeUpdateConsultationStatus, enforceAuth, staffController.updateConsultationStatus);

// PATCH /api/staff/:id/calendar-availability - Update calendar availability (admin only)
router.patch('/:id/calendar-availability', authorizeUpdateCalendar, enforceAuth, staffController.updateStaffCalendar);

// DELETE /api/staff/:id - Delete staff member (admin only)
router.delete('/:id', authorizeDeleteStaff, enforceAuth, staffController.deleteStaff);

// DELETE /api/staff/:id/blocked-times/:blockedTimeId - Delete blocked time (admin only)
router.delete('/:id/blocked-times/:blockedTimeId', authorizeManageBlockedTimes, enforceAuth, staffController.deleteBlockedTime);

export default router;
