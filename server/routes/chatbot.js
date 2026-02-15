import express from 'express';
import rateLimit from 'express-rate-limit';
import * as chatbotController from '../controllers/chatbotController.js';
import {
    authMiddleware,
    publicRoute,
    grant,
    PERMISSIONS,
    enforceAuth,
} from '../middleware/auth.js';

const router = express.Router();

// Stricter rate limit for chatbot messages (prevent abuse)
const chatbotLimiter = rateLimit({
    windowMs: 1 * 60 * 1000, // 1 minute
    max: 15, // 15 messages per minute per IP
    message: {
        success: false,
        error: 'Too many messages. Please wait a moment before trying again.',
    },
});

// Authorization helpers
const authorizePublic = publicRoute;
const authorizeAdmin = [authMiddleware, grant(PERMISSIONS.SETTINGS_MANAGE)];

// ── Public endpoints ──
router.get('/status', authorizePublic, enforceAuth, chatbotController.getStatus);
router.post(
    '/message',
    chatbotLimiter,
    authorizePublic,
    enforceAuth,
    chatbotController.sendMessage
);

// ── Admin endpoints ──
router.get('/config', authorizeAdmin, enforceAuth, chatbotController.getConfig);
router.put('/config', authorizeAdmin, enforceAuth, chatbotController.updateConfig);
router.get('/conversations', authorizeAdmin, enforceAuth, chatbotController.getConversations);
router.delete('/conversations', authorizeAdmin, enforceAuth, chatbotController.clearConversations);

export default router;
