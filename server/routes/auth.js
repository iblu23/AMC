import express from 'express';
import * as authController from '../controllers/authController.js';
import { authMiddleware, publicRoute } from '../middleware/auth.js';

const router = express.Router();

/**
 * Authorization functions for auth endpoints.
 */
const authorizeLogin = publicRoute;
const authorizeRegister = publicRoute; // Note: logic inside controller handles admin count check
const authorizeGetMe = authMiddleware;
const authorizeChangePassword = authMiddleware;

// POST /api/auth/login - Admin login
router.post('/login', authorizeLogin, authController.login);

// POST /api/auth/register - Create admin user (first user or by existing admin)
router.post('/register', authorizeRegister, authController.register);

// GET /api/auth/me - Get current user
router.get('/me', authorizeGetMe, authController.getMe);

// PUT /api/auth/password - Change password
router.put('/password', authorizeChangePassword, authController.changePassword);

export default router;
