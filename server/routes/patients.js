import express from 'express';
import * as patientsController from '../controllers/patientsController.js';
import { authMiddleware, grant, PERMISSIONS, enforceAuth } from '../middleware/auth.js';

const router = express.Router();

/**
 * Authorization functions for patient endpoints.
 * All patient data requires admin access for privacy.
 */
const authorizePatients = [authMiddleware, grant(PERMISSIONS.BOOKINGS_MANAGE)];

// GET /api/patients - Get all patients (admin only)
router.get('/', authorizePatients, enforceAuth, patientsController.getAllPatients);

// GET /api/patients/:id - Get single patient (admin only)
router.get('/:id', authorizePatients, enforceAuth, patientsController.getPatient);

// GET /api/patients/:id/bookings - Get patient bookings (admin only)
router.get('/:id/bookings', authorizePatients, enforceAuth, patientsController.getPatientBookings);

// GET /api/patients/:id/communications - Get patient communications (admin only)
router.get('/:id/communications', authorizePatients, enforceAuth, patientsController.getPatientCommunications);

// POST /api/patients - Create patient (admin only)
router.post('/', authorizePatients, enforceAuth, patientsController.createPatient);

// PUT /api/patients/:id - Update patient (admin only)
router.put('/:id', authorizePatients, enforceAuth, patientsController.updatePatient);

// POST /api/patients/:id/bookings - Create patient booking (admin only)
router.post('/:id/bookings', authorizePatients, enforceAuth, patientsController.createPatientBooking);

// PATCH /api/patients/:patientId/bookings/:bookingId - Update patient booking (admin only)
router.patch('/:patientId/bookings/:bookingId', authorizePatients, enforceAuth, patientsController.updatePatientBooking);

// POST /api/patients/:id/communications - Add communication log (admin only)
router.post('/:id/communications', authorizePatients, enforceAuth, patientsController.addCommunication);

// POST /api/patients/:id/send-sms - Send SMS to patient (admin only)
router.post('/:id/send-sms', authorizePatients, enforceAuth, patientsController.sendSms);

// POST /api/patients/:id/send-email - Send email to patient (admin only)
router.post('/:id/send-email', authorizePatients, enforceAuth, patientsController.sendEmail);

// DELETE /api/patients/:id - Delete patient (admin only)
router.delete('/:id', authorizePatients, enforceAuth, patientsController.deletePatient);

export default router;
