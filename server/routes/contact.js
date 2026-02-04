import express from 'express';
import { body } from 'express-validator';
import * as contactController from '../controllers/contactController.js';
import { publicRoute, enforceAuth } from '../middleware/auth.js';

const router = express.Router();

/**
 * Authorization for submitting contact form.
 * Declared as public.
 */
const authorizeSubmitContact = publicRoute;

// Validation middleware
const contactValidation = [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 100 }),
  body('email').trim().isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('phone').optional().trim().isLength({ max: 20 }),
  body('message').trim().notEmpty().withMessage('Message is required').isLength({ max: 5000 }),
  body('subject').optional().trim().isLength({ max: 200 })
];

// POST /api/contact - Submit contact form
router.post('/', authorizeSubmitContact, enforceAuth, contactValidation, contactController.submitContactForm);

export default router;
