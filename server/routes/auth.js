import express from 'express';
import rateLimit from 'express-rate-limit';
import * as authController from '../controllers/authController.js';
import { authMiddleware, publicRoute, enforceAuth } from '../middleware/auth.js';

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 10, // 10 attempts per window
    message: { success: false, error: 'Too many login attempts. Try again in 15 minutes.' },
    standardHeaders: true,
    legacyHeaders: false,
});

const router = express.Router();

/**
 * Authorization functions for auth endpoints.
 */
const authorizeLogin = publicRoute;
const authorizeRegister = publicRoute; // Note: logic inside controller handles admin count check
const authorizeGetMe = authMiddleware;
const authorizeChangePassword = authMiddleware;

// POST /api/auth/login - Admin login
router.post('/login', authLimiter, authorizeLogin, enforceAuth, authController.login);

// POST /api/auth/register - Create admin user (first user or by existing admin)
router.post('/register', authLimiter, authorizeRegister, enforceAuth, authController.register);

// GET /api/auth/me - Get current user
router.get('/me', authorizeGetMe, enforceAuth, authController.getMe);

// PUT /api/auth/password - Change password
router.put('/password', authorizeChangePassword, enforceAuth, authController.changePassword);

export default router;
