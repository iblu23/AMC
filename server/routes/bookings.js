import express from 'express';
import * as bookingsController from '../controllers/bookingsController.js';
import { authMiddleware, publicRoute, grant, PERMISSIONS, enforceAuth } from '../middleware/auth.js';

const router = express.Router();

/**
 * Authorization functions for booking endpoints.
 */
const authorizeGetAvailableSlots = publicRoute;
const authorizeGetAllBookings = [authMiddleware, grant(PERMISSIONS.BOOKINGS_VIEW)];
const authorizeGetBookingByReference = publicRoute;
const authorizeCreateBooking = publicRoute;
const authorizeCreateConsultation = publicRoute;
const authorizeUpdateBookingStatus = [authMiddleware, grant(PERMISSIONS.BOOKINGS_EDIT)];
const authorizeCancelBooking = publicRoute; // Secure because it checks email in controller

// GET /api/bookings/available-slots - Get available time slots for a date
router.get('/available-slots', authorizeGetAvailableSlots, enforceAuth, bookingsController.getAvailableSlots);

// GET /api/bookings - Get all bookings (admin only)
router.get('/', authorizeGetAllBookings, enforceAuth, bookingsController.getAllBookings);

// GET /api/bookings/:reference - Get booking by reference
router.get('/:reference', authorizeGetBookingByReference, enforceAuth, bookingsController.getBookingByReference);

// POST /api/bookings - Create new booking
router.post('/', authorizeCreateBooking, enforceAuth, bookingsController.createBooking);

// POST /api/bookings/consultation - Create consultation booking (no service required)
router.post('/consultation', authorizeCreateConsultation, enforceAuth, bookingsController.createConsultation);

// PUT /api/bookings/:id/status - Update booking status (admin only)
router.put('/:id/status', authorizeUpdateBookingStatus, enforceAuth, bookingsController.updateBookingStatus);

// DELETE /api/bookings/:id - Cancel booking
router.delete('/:id', authorizeCancelBooking, enforceAuth, bookingsController.cancelBooking);

// POST /api/bookings/bulk-delete - Bulk delete bookings
router.post('/bulk-delete', [authMiddleware, grant(PERMISSIONS.BOOKINGS_EDIT)], enforceAuth, bookingsController.bulkDeleteBookings);

export default router;
