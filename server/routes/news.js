import express from 'express';
import * as newsController from '../controllers/newsController.js';
import { upload } from '../middleware/upload.js';
import { authMiddleware, adminOnly, publicRoute } from '../middleware/auth.js';

const router = express.Router();

/**
 * Authorization functions for news endpoints.
 * GET requests are public, mutations require admin access.
 */
const authorizeGetAllNews = publicRoute;
const authorizeGetNewsBySlug = publicRoute;
const authorizeCreateNews = [authMiddleware, adminOnly];
const authorizeUpdateNews = [authMiddleware, adminOnly];
const authorizeDeleteNews = [authMiddleware, adminOnly];

// GET /api/news - Get all news articles
router.get('/', authorizeGetAllNews, newsController.getAllNews);

// GET /api/news/:slug - Get single news article by slug
router.get('/:slug', authorizeGetNewsBySlug, newsController.getNewsBySlug);

// POST /api/news - Create news article (admin only)
router.post('/', authorizeCreateNews, upload.single('image'), newsController.createNews);

// PUT /api/news/:id - Update news article (admin only)
router.put('/:id', authorizeUpdateNews, upload.single('image'), newsController.updateNews);

// DELETE /api/news/:id - Delete news article (admin only)
router.delete('/:id', authorizeDeleteNews, newsController.deleteNews);

export default router;
