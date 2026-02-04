import express from 'express';
import contactRoutes from './contact.js';
import dataRoutes from './data.js';

const router = express.Router();

// Mount route modules
router.use('/contact', contactRoutes);
router.use('/data', dataRoutes);

// API info endpoint
router.get('/', (req, res) => {
  res.json({
    message: 'AMC API',
    version: '1.0.0',
    endpoints: {
      contact: '/api/contact',
      data: '/api/data'
    }
  });
});

export default router;
