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
// Reduced to 3 req/min to match OpenAI free tier limits
const chatbotLimiter = rateLimit({
    windowMs: 1 * 60 * 1000, // 1 minute
    max: 3, // 3 messages per minute per IP (matches OpenAI free tier)
    message: {
        success: false,
        error: 'Too many messages. Please wait a moment before trying again. (Limit: 3 messages per minute)',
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
router.delete('/memory', authorizeAdmin, enforceAuth, chatbotController.clearMemory);

export default router;
