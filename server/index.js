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
import { initializeDatabase } from './config/database.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Security middleware
app.use(
    helmet({
        crossOriginResourcePolicy: { policy: 'cross-origin' },
        crossOriginEmbedderPolicy: false,
    })
);
app.use(
    cors({
        origin: function (origin, callback) {
            // Allow requests with no origin (mobile apps, curl, server-to-server, Vercel same-origin)
            if (!origin) return callback(null, true);

            // If CORS_ORIGIN env var is set, use it as whitelist (comma-separated)
            if (process.env.CORS_ORIGIN) {
                const allowed = process.env.CORS_ORIGIN.split(',').map((s) => s.trim());
                if (allowed.includes(origin) || allowed.includes('*')) return callback(null, true);
                return callback(new Error('Not allowed by CORS'));
            }

            // Default allowed origins
            const allowedOrigins = [
                'http://localhost:3000',
                'http://localhost:5173',
                'http://localhost:5174',
                'http://127.0.0.1:5173',
                'http://127.0.0.1:5174',
                'http://localhost:3001',
                'https://artmedicalcenter.eu',
                'https://www.artmedicalcenter.eu',
                'https://amc-vision.vercel.app',
            ];

            if (allowedOrigins.includes(origin)) {
                return callback(null, true);
            }

            // Allow any Vercel preview deployment
            if (/\.vercel\.app$/.test(origin)) {
                return callback(null, true);
            }

            // On Vercel, the frontend and API share the same origin, so this
            // should rarely be hit.  Log the rejection for debugging.
            console.warn(`CORS: rejected origin "${origin}"`);
            return callback(new Error('Not allowed by CORS'));
        },
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization'],
    })
);

// Rate limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 1000, // limit each IP to 1000 requests per windowMs (increased for development)
    message: { error: 'Too many requests, please try again later.' },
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
    console.log(
        `${new Date().toISOString()} - [${process.env.VERCEL ? 'Vercel' : 'Local'}] ${req.method} ${req.path}`
    );
    next();
});

// Database initialization gate — ensures DB is ready before handling requests
let dbInitPromise = null;
let dbReady = false;
let dbInitError = null;

function ensureDbReady() {
    if (!dbInitPromise) {
        dbInitPromise = initializeDatabase()
            .then(() => {
                console.log('✅ Database initialized successfully');
                dbReady = true;
            })
            .catch((err) => {
                console.error('Failed to initialize database:', err.message, err.stack);
                dbInitError = err.message;
                // Mark as ready anyway so the server doesn't hang — routes will
                // return their own DB errors if the connection is truly broken.
                dbReady = true;
            });
    }
    return dbInitPromise;
}

// Middleware: block all requests until DB initialization completes
app.use(async (req, res, next) => {
    if (!dbReady) {
        await ensureDbReady();
    }
    next();
});

// Primary API Router
app.use('/api', apiRoutes);

// Serve static files from public directory
app.use('/images', express.static(path.join(__dirname, '..', 'public', 'images')));
app.use('/icons', express.static(path.join(__dirname, '..', 'public', 'icons')));
app.use('/uploads', express.static(path.join(__dirname, '..', 'public', 'uploads')));
app.use('/media', express.static(path.join(__dirname, '..', 'public', 'media')));

// If a production build exists, serve it as static files and fall back to index.html
const distPath = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distPath)) {
    app.use(express.static(distPath));

    // Serve index.html for all non-API routes (SPA fallback)
    app.get('*', (req, res, next) => {
        // Keep API and special endpoints handled by their routes
        if (
            req.path.startsWith('/api') ||
            req.path.startsWith('/uploads') ||
            req.path.startsWith('/media') ||
            req.path === '/health'
        ) {
            return next();
        }
        res.sendFile(path.join(distPath, 'index.html'));
    });
}

// Health check endpoint (explicitly public)
app.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        dbReady,
        dbInitError: dbInitError || null,
        hasDbUrl: !!process.env.DATABASE_URL,
        isVercel: !!process.env.VERCEL,
    });
});

// Root endpoint (explicitly public)
app.get('/', (req, res) => {
    res.json({
        message: 'AMC Backend API Server',
        version: '1.0.0',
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
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, _next) => {
    console.error('SERVER ERROR:', err);
    res.status(err.status || 500).json({
        success: false,
        error: 'Internal server error',
        message:
            process.env.NODE_ENV === 'production' ? 'An unexpected error occurred.' : err.message,
    });
});

// Start initialization eagerly
ensureDbReady();

// Only start server if not in serverless environment (Vercel)
if (!process.env.VERCEL) {
    ensureDbReady().then(() => {
        app.listen(PORT, () => {
            console.log(`🚀 Server running on http://localhost:${PORT}`);
            console.log(`📡 API available at http://localhost:${PORT}/api`);
        });
    });
}

export default app;
