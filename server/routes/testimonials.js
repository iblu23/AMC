import express from 'express';
import * as testimonialsController from '../controllers/testimonialsController.js';
import { authMiddleware, grant, PERMISSIONS, enforceAuth, publicRoute, verifyToken } from '../middleware/auth.js';

const router = express.Router();

const authorizeAdmin = [authMiddleware, grant(PERMISSIONS.SETTINGS_MANAGE)];

// Optionally parse JWT without requiring it — populates req.user if token present
const optionalAuth = (req, res, next) => {
    req._authorized = true;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
        const decoded = verifyToken(authHeader.split(' ')[1]);
        if (decoded) req.user = decoded;
    }
    next();
};

// GET /api/testimonials - Public (visible only) or admin (all with ?all=true + valid token)
router.get('/', optionalAuth, testimonialsController.getTestimonials);

// GET /api/testimonials/:id - Public
router.get('/:id', optionalAuth, testimonialsController.getTestimonial);

// POST /api/testimonials - Admin: create manual testimonial
router.post('/', ...authorizeAdmin, enforceAuth, testimonialsController.createTestimonial);

// PUT /api/testimonials/:id - Admin: update
router.put('/:id', ...authorizeAdmin, enforceAuth, testimonialsController.updateTestimonial);

// DELETE /api/testimonials/:id - Admin: delete
router.delete('/:id', ...authorizeAdmin, enforceAuth, testimonialsController.deleteTestimonial);

// POST /api/testimonials/sync - Admin: bulk import from ZnanyLekarz/Google
// MUST be before /:id/translate to prevent Express matching 'sync' as :id
router.post('/sync', ...authorizeAdmin, enforceAuth, testimonialsController.syncTestimonials);

// POST /api/testimonials/:id/translate - Admin: Gemini auto-translate
router.post('/:id/translate', ...authorizeAdmin, enforceAuth, testimonialsController.translateTestimonial);

// PATCH /api/testimonials/:id/visibility - Admin: toggle visible
router.patch('/:id/visibility', ...authorizeAdmin, enforceAuth, testimonialsController.toggleVisibility);

export default router;
