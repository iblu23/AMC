/** NEXT.JS PREP: [Status: REPLACE]
 * This entire Express server is replaced by Next.js Route Handlers + middleware.
 * 
 * MAPPING:
 * - helmet() CSP/HSTS → next.config.ts headers() + middleware.ts
 * - cors() → Not needed (same-origin in Next.js)
 * - express-rate-limit → Upstash @upstash/ratelimit or custom middleware
 * - express.json() → Built-in (NextRequest.json())
 * - multer (file upload) → formData parsing in route handlers
 * - CSRF middleware → Not needed (Next.js uses SameSite cookies)
 * - Locale detection → next-intl middleware
 * - DB init gate → Prisma client auto-connects
 * - Static file serving → Next.js public/ directory
 * - SPA fallback → Not needed (file-based routing)
 * - api/index.js Vercel wrapper → Not needed (native Next.js serverless)
 * 
 * SEE: next-skeletons/src/middleware.ts for Next.js middleware template
 * SEE: next-skeletons/next.config.ts for headers/security config
 */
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
import { csrfProtection } from './middleware/csrf.js';
import { initializeDatabase } from './config/database.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const app = express();
const PORT = process.env.PORT || 3001;

// Security middleware
app.use(
    helmet({
        crossOriginResourcePolicy: { policy: 'cross-origin' },
        crossOriginEmbedderPolicy: false,
        contentSecurityPolicy: {
            directives: {
                defaultSrc: ["'self'"],
                scriptSrc: [
                    "'self'",
                    "'unsafe-inline'",
                    // Required for Three.js WebGL shader compilation (GLSL)
                    "'unsafe-eval'",
                    'https://js.stripe.com',
                    'https://newassets.hcaptcha.com',
                    'https://hcaptcha.com',
                ],
                styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
                imgSrc: [
                    "'self'",
                    'data:',
                    'blob:',
                    'https://*.vercel-storage.com',
                    'https://*.public.blob.vercel-storage.com',
                    'https://*.r2.cloudflarestorage.com',
                    'https://*.r2.dev',
                    'https://pub-565505291ace4bbfb86082c8367bf66c.r2.dev',
                ],
                fontSrc: ["'self'", 'https://fonts.gstatic.com'],
                connectSrc: [
                    "'self'",
                    'https://api.stripe.com',
                    'https://*.sentry.io',
                    'https://*.ingest.sentry.io',
                    'https://*.r2.cloudflarestorage.com',
                    'https://*.r2.dev',
                ],
                frameSrc: [
                    "'self'",
                    'https://js.stripe.com',
                    'https://newassets.hcaptcha.com',
                    'https://hcaptcha.com',
                ],
                // Disabled: causes Chrome to redirect HTTP→HTTPS on localhost,
                // triggering CHROME_INTERSTITIAL_ERROR in Lighthouse CI.
                // Production HTTPS enforcement is handled by Vercel/hosting layer.
                upgradeInsecureRequests: null,
            },
        },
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
                'https://artmedicalcenter-vision.vercel.app',
                'https://amc-vision.vercel.app',
            ];

            if (allowedOrigins.includes(origin)) {
                return callback(null, true);
            }

            // Allow project-specific Vercel preview deployments only
            if (
                /^https:\/\/(amc-vision|artmedicalcenter-vision)[a-z0-9-]*\.vercel\.app$/.test(
                    origin
                )
            ) {
                return callback(null, true);
            }

            // On Vercel, the frontend and API share the same origin, so this
            // should rarely be hit.  Log the rejection for debugging.
            console.warn(`CORS: rejected origin "${origin}"`);
            return callback(new Error('Not allowed by CORS'));
        },
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    })
);

// Rate limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 1000, // limit each IP to 1000 requests per windowMs (increased for development)
    message: { error: 'Too many requests, please try again later.' },
    // On Vercel, the Forwarded header is set by the proxy layer.
    // Provide a custom keyGenerator so express-rate-limit doesn't throw
    // ERR_ERL_FORWARDED_HEADER validation errors.
    keyGenerator: (req) =>
        req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.ip || 'unknown',
    validate: false,
});
app.use('/api', limiter);

// Stripe webhook needs raw body BEFORE json parsing for signature verification
app.use('/api/payments/webhook', express.raw({ type: 'application/json' }));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// CSRF protection for mutation requests
app.use('/api', csrfProtection);

// Locale detection middleware — parses Accept-Language header
// Sets req.detectedLang to 'pl', 'en', or 'de' (fallback: 'pl')
// Controllers can use req.query.lang || req.detectedLang
const SUPPORTED_LANGS = ['pl', 'en', 'de'];
app.use('/api', (req, res, next) => {
    if (!req.query.lang) {
        const acceptLang = req.headers['accept-language'] || '';
        const preferred = acceptLang
            .split(',')
            .map((part) => {
                const [lang, q] = part.trim().split(';q=');
                return { lang: lang.split('-')[0].toLowerCase(), q: q ? parseFloat(q) : 1 };
            })
            .sort((a, b) => b.q - a.q)
            .find((entry) => SUPPORTED_LANGS.includes(entry.lang));
        req.detectedLang = preferred ? preferred.lang : 'pl';
    } else {
        req.detectedLang = SUPPORTED_LANGS.includes(req.query.lang) ? req.query.lang : 'pl';
    }
    next();
});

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
let dbInitAttempts = 0;
const MAX_INIT_ATTEMPTS = 3;

async function ensureDbReady() {
    if (!dbInitPromise) {
        dbInitPromise = (async () => {
            while (dbInitAttempts < MAX_INIT_ATTEMPTS && !dbReady) {
                dbInitAttempts++;
                try {
                    console.log(
                        `🔄 Database initialization attempt ${dbInitAttempts}/${MAX_INIT_ATTEMPTS}`
                    );
                    await initializeDatabase();
                    console.log('✅ Database initialized successfully');
                    dbReady = true;
                    return;
                } catch (err) {
                    console.error(
                        `❌ Database init attempt ${dbInitAttempts} failed:`,
                        err.message
                    );
                    if (dbInitAttempts < MAX_INIT_ATTEMPTS) {
                        const delay = Math.min(1000 * dbInitAttempts, 3000);
                        console.log(`⏳ Retrying in ${delay}ms...`);
                        await new Promise((resolve) => setTimeout(resolve, delay));
                    } else {
                        console.error('❌ All database initialization attempts failed');
                        console.error('Full error:', err.stack);
                        throw err;
                    }
                }
            }
        })();
    }
    return dbInitPromise;
}

// Middleware: block all requests until DB initialization completes
app.use(async (req, res, next) => {
    if (!dbReady) {
        await ensureDbReady();
    }
    if (!dbReady) {
        return res.status(503).json({
            success: false,
            error: 'Service temporarily unavailable — database initialization failed',
        });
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
app.use('/fonts', express.static(path.join(__dirname, '..', 'public', 'fonts')));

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

// Health check endpoint (explicitly public, no sensitive info)
app.get('/health', (req, res) => {
    res.json({
        status: dbReady ? 'ok' : 'degraded',
        timestamp: new Date().toISOString(),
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
