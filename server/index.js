import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

// Route imports
import apiRoutes from './routes/api.js';
import { publicRoute, enforceAuth } from './middleware/auth.js';
import { seedBuiltinPresets } from './controllers/themePresetsController.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Security middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  crossOriginEmbedderPolicy: false,
}));
app.use(cors({
  origin: process.env.CORS_ORIGIN || ['http://localhost:3000', 'http://localhost:5173'],
  credentials: true
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // limit each IP to 1000 requests per windowMs (increased for development)
  message: { error: 'Too many requests, please try again later.' }
});
app.use('/api', limiter);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, '..', 'public', 'uploads')));
app.use('/media', express.static(path.join(__dirname, '..', 'public', 'media')));

// Request logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - [${process.env.VERCEL ? 'Vercel' : 'Local'}] ${req.method} ${req.path}`);
  next();
});

// Primary API Router
app.use('/api', apiRoutes);

// Serve static files from public directory
app.use('/images', express.static(path.join(__dirname, '..', 'public', 'images')));
app.use('/icons', express.static(path.join(__dirname, '..', 'public', 'icons')));
app.use('/uploads', express.static(path.join(__dirname, '..', 'public', 'uploads')));
app.use('/media', express.static(path.join(__dirname, '..', 'public', 'media')));

// Health check endpoint (explicitly public)
app.get('/health', publicRoute, enforceAuth, (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Root endpoint (explicitly public)
app.get('/', publicRoute, enforceAuth, (req, res) => {
  res.json({
    message: 'AMC Backend API Server',
    version: '1.0.0'
  });
});

// 404 handler for API
app.use('/api/*', publicRoute, enforceAuth, (req, res) => {
  res.status(404).json({ error: `API route not found: ${req.originalUrl}` });
});

// 404 handler for other routes
app.use(publicRoute, enforceAuth, (req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Error handling middleware
app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
  console.error('SERVER ERROR:', err);
  res.status(err.status || 500).json({
    success: false,
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'production'
      ? 'An unexpected error occurred.'
      : err.message
  });
});

// Seed built-in theme presets from JSON
try {
  const seedPath = path.join(__dirname, 'data', 'theme-presets-seed.json');
  if (fs.existsSync(seedPath)) {
    const seedData = JSON.parse(fs.readFileSync(seedPath, 'utf-8'));
    seedBuiltinPresets(seedData.map(p => p.config));
  }
} catch (error) {
  console.error('Theme preset seeding warning:', error.message);
}

// Only start server if not in serverless environment (Vercel)
if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
    console.log(`📡 API available at http://localhost:${PORT}/api`);
  });
}

export default app;
