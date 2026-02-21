import express from 'express';
import * as apiController from '../controllers/apiController.js';

// Route imports
import authRoutes from './auth.js';
import staffRoutes from './staff.js';
import newsRoutes from './news.js';
import imagesRoutes from './images.js';
import servicesRoutes from './services.js';
import bookingsRoutes from './bookings.js';
import paymentsRoutes from './payments.js';
import contactRoutes from './contact.js';
import dataRoutes from './data.js';
import proceduresRoutes from './procedures.js';
import patientsRoutes from './patients.js';
import dashboardRoutes from './dashboard.js';
import settingsRoutes from './settings.js';
import gallerySectionsRoutes from './gallerySections.js';
import sectionBackgroundsRoutes from './sectionBackgrounds.js';
import specialtiesRoutes from './specialties.js';
import chatbotRoutes from './chatbot.js';
import translationsRoutes from './translations.js';
import aiRoutes from './ai.js';
import profilesMediaRoutes from './profilesMedia.js';
import testimonialsRoutes from './testimonials.js';
import procedureCategoriesRoutes from './procedureCategories.js';

const router = express.Router();

// Mount sub-routes
router.use('/auth', authRoutes);
router.use('/staff', staffRoutes);
router.use('/news', newsRoutes);
router.use('/images', imagesRoutes);
router.use('/services', servicesRoutes);
router.use('/bookings', bookingsRoutes);
router.use('/payments', paymentsRoutes);
router.use('/contact', contactRoutes);
router.use('/data', dataRoutes);
router.use('/procedures', proceduresRoutes);
router.use('/patients', patientsRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/settings', settingsRoutes);
router.use('/gallery-sections', gallerySectionsRoutes);
router.use('/section-backgrounds', sectionBackgroundsRoutes);
router.use('/specialties', specialtiesRoutes);
router.use('/chatbot', chatbotRoutes);
router.use('/translations', translationsRoutes);
router.use('/ai', aiRoutes);
router.use('/profiles-media', profilesMediaRoutes);
router.use('/testimonials', testimonialsRoutes);
router.use('/procedure-categories', procedureCategoriesRoutes);

// API info endpoint
router.get('/', apiController.getApiInfo);

export default router;
