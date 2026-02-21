import express from 'express';
import * as staffController from '../controllers/staffController.js';
import { upload } from '../middleware/upload.js';
import { authMiddleware, grant, PERMISSIONS, enforceAuth } from '../middleware/auth.js';
import staffCertificationsRoutes from './staffCertifications.js';

const router = express.Router();
const authorizeCreateStaff = [authMiddleware, grant(PERMISSIONS.STAFF_MANAGE)];
const authorizeUpdateStaff = [authMiddleware, grant(PERMISSIONS.STAFF_MANAGE)];
const authorizeUpdateConsultationStatus = [authMiddleware, grant(PERMISSIONS.STAFF_MANAGE)];
const authorizeUpdateCalendar = [authMiddleware, grant(PERMISSIONS.STAFF_MANAGE)];
const authorizeManageBlockedTimes = [authMiddleware, grant(PERMISSIONS.STAFF_MANAGE)];
const authorizeDeleteStaff = [authMiddleware, grant(PERMISSIONS.STAFF_MANAGE)];
const authorizeReorderStaff = [authMiddleware, grant(PERMISSIONS.STAFF_MANAGE)];

// Mount certifications sub-routes
router.use('/:staffId/certifications', staffCertificationsRoutes);

// GET /api/staff - Get all staff members
router.get('/', staffController.getAllStaff);

// GET /api/staff/available - Get available staff for consultation
router.get('/available', staffController.getAvailableStaff);

// GET /api/staff/available-at - Get available staff for specific date/time
router.get('/available-at', staffController.getAvailableStaffAt);

// GET /api/staff/:id - Get single staff member
router.get('/:id', staffController.getStaffById);

// GET /api/staff/:id/calendar - Get staff calendar availability
router.get('/:id/calendar', staffController.getStaffCalendar);

// GET /api/staff/:id/available-slots - Get available time slots for a date
router.get('/:id/available-slots', staffController.getStaffAvailableSlots);

// GET /api/staff/:id/available-dates - Get dates with availability
router.get('/:id/available-dates', staffController.getStaffAvailableDates);

// POST /api/staff - Create staff member (admin only)
router.post(
    '/',
    authorizeCreateStaff,
    enforceAuth,
    upload.single('image'),
    staffController.createStaff
);

// POST /api/staff/:id/blocked-times - Add blocked time period (admin only)
router.post(
    '/:id/blocked-times',
    authorizeManageBlockedTimes,
    enforceAuth,
    staffController.addBlockedTime
);

// PUT /api/staff/:id - Update staff member (admin only)
router.put(
    '/:id',
    authorizeUpdateStaff,
    enforceAuth,
    upload.single('image'),
    staffController.updateStaff
);

// PATCH /api/staff/:id/consultation-status - Update consultation status (admin only)
router.patch(
    '/:id/consultation-status',
    authorizeUpdateConsultationStatus,
    enforceAuth,
    staffController.updateConsultationStatus
);

// PATCH /api/staff/:id/calendar-availability - Update calendar availability (admin only)
router.patch(
    '/:id/calendar-availability',
    authorizeUpdateCalendar,
    enforceAuth,
    staffController.updateStaffCalendar
);

// PATCH /api/staff/reorder - Reorder staff members (admin only)
router.patch('/reorder', authorizeReorderStaff, enforceAuth, staffController.reorderStaff);

// DELETE /api/staff/:id - Delete staff member (admin only)
router.delete('/:id', authorizeDeleteStaff, enforceAuth, staffController.deleteStaff);

// DELETE /api/staff/:id/blocked-times/:blockedTimeId - Delete blocked time (admin only)
router.delete(
    '/:id/blocked-times/:blockedTimeId',
    authorizeManageBlockedTimes,
    enforceAuth,
    staffController.deleteBlockedTime
);

export default router;
