import express from 'express';
import * as authController from '../controllers/authController.js';
import { authMiddleware, publicRoute, enforceAuth } from '../middleware/auth.js';

const router = express.Router();

/**
 * Authorization functions for auth endpoints.
 */
const authorizeLogin = publicRoute;
const authorizeRegister = publicRoute; // Note: logic inside controller handles admin count check
const authorizeGetMe = authMiddleware;
const authorizeChangePassword = authMiddleware;

// POST /api/auth/login - Admin login
router.post('/login', authorizeLogin, enforceAuth, authController.login);

// POST /api/auth/register - Create admin user (first user or by existing admin)
router.post('/register', authorizeRegister, enforceAuth, authController.register);

// GET /api/auth/me - Get current user
router.get('/me', authorizeGetMe, enforceAuth, authController.getMe);

// PUT /api/auth/password - Change password
router.put('/password', authorizeChangePassword, enforceAuth, authController.changePassword);

export default router;
