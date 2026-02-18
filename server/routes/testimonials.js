import express from 'express';
import * as testimonialsController from '../controllers/testimonialsController.js';
import { authMiddleware, grant, PERMISSIONS, enforceAuth, publicRoute } from '../middleware/auth.js';

const router = express.Router();

const authorizeAdmin = [authMiddleware, grant(PERMISSIONS.SETTINGS_MANAGE)];

// GET /api/testimonials - Public (visible only) or admin (all with ?all=true)
router.get('/', publicRoute, enforceAuth, testimonialsController.getTestimonials);

// GET /api/testimonials/:id - Public
router.get('/:id', publicRoute, enforceAuth, testimonialsController.getTestimonial);

// POST /api/testimonials - Admin: create manual testimonial
router.post('/', ...authorizeAdmin, enforceAuth, testimonialsController.createTestimonial);

// PUT /api/testimonials/:id - Admin: update
router.put('/:id', ...authorizeAdmin, enforceAuth, testimonialsController.updateTestimonial);

// DELETE /api/testimonials/:id - Admin: delete
router.delete('/:id', ...authorizeAdmin, enforceAuth, testimonialsController.deleteTestimonial);

// POST /api/testimonials/:id/translate - Admin: Gemini auto-translate
router.post('/:id/translate', ...authorizeAdmin, enforceAuth, testimonialsController.translateTestimonial);

// POST /api/testimonials/sync - Admin: bulk import from ZnanyLekarz/Google
router.post('/sync', ...authorizeAdmin, enforceAuth, testimonialsController.syncTestimonials);

// PATCH /api/testimonials/:id/visibility - Admin: toggle visible
router.patch('/:id/visibility', ...authorizeAdmin, enforceAuth, testimonialsController.toggleVisibility);

export default router;
