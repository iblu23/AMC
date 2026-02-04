import express from 'express';
import * as bookingsController from '../controllers/bookingsController.js';
import { authMiddleware, adminOnly, publicRoute } from '../middleware/auth.js';

const router = express.Router();

/**
 * Authorization functions for booking endpoints.
 */
const authorizeGetAvailableSlots = publicRoute;
const authorizeGetAllBookings = [authMiddleware, adminOnly];
const authorizeGetBookingByReference = publicRoute;
const authorizeCreateBooking = publicRoute;
const authorizeCreateConsultation = publicRoute;
const authorizeUpdateBookingStatus = [authMiddleware, adminOnly];
const authorizeCancelBooking = publicRoute; // Secure because it checks email in controller

// GET /api/bookings/available-slots - Get available time slots for a date
router.get('/available-slots', authorizeGetAvailableSlots, bookingsController.getAvailableSlots);

// GET /api/bookings - Get all bookings (admin only)
router.get('/', authorizeGetAllBookings, bookingsController.getAllBookings);

// GET /api/bookings/:reference - Get booking by reference
router.get('/:reference', authorizeGetBookingByReference, bookingsController.getBookingByReference);

// POST /api/bookings - Create new booking
router.post('/', authorizeCreateBooking, bookingsController.createBooking);

// POST /api/bookings/consultation - Create consultation booking (no service required)
router.post('/consultation', authorizeCreateConsultation, bookingsController.createConsultation);

// PUT /api/bookings/:id/status - Update booking status (admin only)
router.put('/:id/status', authorizeUpdateBookingStatus, bookingsController.updateBookingStatus);

// DELETE /api/bookings/:id - Cancel booking
router.delete('/:id', authorizeCancelBooking, bookingsController.cancelBooking);

export default router;
