# AMC-VISION Production Readiness Audit

**Date:** 2025-02-15  
**Auditor:** Cascade AI  
**Scope:** Full codebase — frontend (Vite + React 18), backend (Express + PostgreSQL), deployment (Vercel), CI/CD (GitHub Actions)

---

## Table of Contents

1. [CRITICAL Issues (Immediate Fix Required)](#1-critical-issues)
2. [HIGH Issues](#2-high-issues)
3. [MEDIUM Issues](#3-medium-issues)
4. [LOW Issues](#4-low-issues)
5. [Prioritized Implementation Roadmap](#5-prioritized-implementation-roadmap)
6. [Production Hardening Checklist](#6-production-hardening-checklist)
7. [Production Readiness Score](#7-production-readiness-score)

---

## 1. CRITICAL Issues

### CRIT-01: Vercel Blob Token Committed to Git

**File:** `.env` line 23  
**Risk:** CRITICAL — Secret credential exposure  
**Root Cause:** The `.env` file contains a real `BLOB_READ_WRITE_TOKEN` value (`vercel_blob_rw_jNDf2fNK...`). While `.env` is in `.gitignore`, the token is hardcoded in a file that could be accidentally committed, shared, or leaked. If this token was ever committed to git history, it is permanently compromised.

**Production Impact:** An attacker with this token can read, write, and delete all files in your Vercel Blob store — including patient images, gallery photos, and uploaded content.

**Fix:**
1. Immediately rotate the token in Vercel Dashboard → Storage → Blob → Regenerate Token
2. Verify it was never committed: `git log --all -p -- .env | grep BLOB_READ_WRITE_TOKEN`
3. If found in history, use `git filter-branch` or BFG Repo-Cleaner to purge it
4. Remove the value from `.env`, keep only the key:

```diff
- BLOB_READ_WRITE_TOKEN=vercel_blob_rw_jNDf2fNKGJwJaYLo_P7G7mt6msCnSjUzC2Eer7Q8D75AjnO
+ BLOB_READ_WRITE_TOKEN=
```

---

### CRIT-02: Default JWT Secret in Production

**File:** `server/middleware/auth.js` line 3  
**Risk:** CRITICAL — Authentication bypass  
**Root Cause:** The JWT secret has a hardcoded fallback: `'your-super-secret-jwt-key-change-in-production'`. If `JWT_SECRET` is not set in the Vercel environment, **every JWT is signed with a publicly known key**. Any attacker can forge admin tokens.

**Production Impact:** Complete admin panel takeover. Attacker can create/delete content, access patient data (PESEL numbers, medical history), modify bookings, and exfiltrate PII.

**Fix:**
```diff
- const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production';
+ const JWT_SECRET = process.env.JWT_SECRET;
+ if (!JWT_SECRET) {
+     console.error('FATAL: JWT_SECRET environment variable is not set. Server cannot start securely.');
+     process.exit(1);
+ }
```

Also generate a strong secret: `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"` and set it in Vercel env vars.

---

### CRIT-03: Open Admin Registration Endpoint

**File:** `server/routes/auth.js` line 11, `server/controllers/authController.js` lines 61-92  
**Risk:** CRITICAL — Privilege escalation  
**Root Cause:** `POST /api/auth/register` is marked `publicRoute` with the comment "logic inside controller handles admin count check" — but **the controller has NO admin count check**. Anyone can register unlimited admin accounts with any role, including `superadmin`.

**Production Impact:** Any anonymous user can create a superadmin account and take full control of the system.

**Fix:**
```diff
// server/controllers/authController.js - register function
export const register = async (req, res) => {
    try {
        const { email, password, name, role = 'admin' } = req.body;

        if (!email || !password || !name) {
            return res.status(400).json({ success: false, error: 'Email, password, and name are required' });
        }

+       // Only allow registration if no admin users exist (first-time setup)
+       // OR if the request comes from an authenticated admin
+       const { rows: countRows } = await db.query('SELECT COUNT(*) as count FROM admin_users');
+       const adminCount = parseInt(countRows[0].count);
+       
+       if (adminCount > 0) {
+           // Require authentication for subsequent registrations
+           const authHeader = req.headers.authorization;
+           if (!authHeader || !authHeader.startsWith('Bearer ')) {
+               return res.status(403).json({ success: false, error: 'Registration requires admin authentication' });
+           }
+           const { verifyToken } = await import('../middleware/auth.js');
+           const decoded = verifyToken(authHeader.split(' ')[1]);
+           if (!decoded || (decoded.role !== 'admin' && decoded.role !== 'superadmin')) {
+               return res.status(403).json({ success: false, error: 'Only admins can register new users' });
+           }
+       }
+
+       // Restrict allowed roles
+       const allowedRoles = ['admin', 'staff'];
+       const safeRole = allowedRoles.includes(role) ? role : 'staff';
```

---

### CRIT-04: Default Admin Credentials Seeded in Production

**File:** `server/config/database.js` lines 664-671  
**Risk:** CRITICAL — Known default credentials  
**Root Cause:** On every fresh database (including production Neon DB), the system seeds `admin@amc.com / admin123`. This password is logged to stdout and is trivially guessable.

**Production Impact:** If the admin doesn't change the password immediately, any attacker who knows this is an AMC site can log in with `admin@amc.com / admin123`.

**Fix:**
```diff
        if (parseInt(adminCount) === 0) {
-           console.log('Seeding default admin user...');
-           const hashedPassword = await bcrypt.hash('admin123', 10);
-           await client.query(
-               'INSERT INTO admin_users (email, password_hash, name, role) VALUES ($1, $2, $3, $4)',
-               ['admin@amc.com', hashedPassword, 'Admin User', 'admin']
-           );
-           console.log('Default admin user seeded: admin@amc.com / admin123');
+           // In production, do NOT seed a default admin. Require manual setup.
+           if (process.env.NODE_ENV === 'production' || isVercel) {
+               console.warn('⚠️  No admin users found. Use the CLI or first-time setup endpoint to create one.');
+           } else {
+               console.log('Seeding default admin user for development...');
+               const hashedPassword = await bcrypt.hash('admin123', 10);
+               await client.query(
+                   'INSERT INTO admin_users (email, password_hash, name, role) VALUES ($1, $2, $3, $4)',
+                   ['admin@amc.com', hashedPassword, 'Admin User', 'admin']
+               );
+               console.log('Default admin user seeded (dev only): admin@amc.com / admin123');
+           }
        }
```

---

### CRIT-05: Stored XSS via News Content

**File:** `src/components/NewsModal.tsx` line 59  
**Risk:** CRITICAL — Cross-site scripting  
**Root Cause:** `dangerouslySetInnerHTML={{ __html: article.content }}` renders raw HTML from the database without sanitization. While the news creation endpoint requires admin auth, if an admin account is compromised (see CRIT-02, CRIT-03, CRIT-04), an attacker can inject `<script>` tags that execute for every visitor viewing the article.

**Production Impact:** Session hijacking, credential theft, defacement, malware distribution to all site visitors.

**Fix:**
```diff
+ import { sanitizeHtml } from '../utils/sanitize';

  <div
      className="text-slate-600 dark:text-slate-400"
-     dangerouslySetInnerHTML={{ __html: article.content }}
+     dangerouslySetInnerHTML={{ __html: sanitizeHtml(article.content) }}
  />
```

The `sanitizeHtml` utility already exists at `src/utils/sanitize.ts` using DOMPurify — it just isn't being used here.

---

### CRIT-06: Email Header Injection in Contact Form

**File:** `server/controllers/contactController.js` lines 41-48  
**Risk:** CRITICAL — Email injection / spam relay  
**Root Cause:** User-supplied `name`, `email`, `phone`, and `message` are interpolated directly into the HTML email body without server-side sanitization. The `subject` field is also used directly. While express-validator trims and validates format, it does NOT sanitize HTML entities.

**Production Impact:** An attacker can inject HTML/JS into emails sent to the clinic's inbox, or manipulate email headers via the `replyTo` field if nodemailer doesn't properly escape it.

**Fix:**
```diff
+ function escapeHtml(str) {
+     return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
+               .replace(/"/g, '&quot;').replace(/'/g, '&#039;');
+ }

  await transporter.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: process.env.CONTACT_EMAIL || process.env.SMTP_USER,
      replyTo: email,
-     subject: subject || `Contact Form: Message from ${name}`,
+     subject: subject ? escapeHtml(subject) : `Contact Form: Message from ${escapeHtml(name)}`,
      html: `
-         <h2>New Contact Form Submission</h2>
-         <p><strong>Name:</strong> ${name}</p>
-         <p><strong>Email:</strong> ${email}</p>
-         ${phone ? `<p><strong>Phone:</strong> ${phone}</p>` : ''}
-         <p><strong>Message:</strong></p>
-         <p>${message.replace(/\n/g, '<br>')}</p>
+         <h2>New Contact Form Submission</h2>
+         <p><strong>Name:</strong> ${escapeHtml(name)}</p>
+         <p><strong>Email:</strong> ${escapeHtml(email)}</p>
+         ${phone ? `<p><strong>Phone:</strong> ${escapeHtml(phone)}</p>` : ''}
+         <p><strong>Message:</strong></p>
+         <p>${escapeHtml(message).replace(/\n/g, '<br>')}</p>
      `
  });
```

---

## 2. HIGH Issues

### HIGH-01: No CSRF Protection

**Risk:** HIGH  
**Root Cause:** The entire API has zero CSRF protection. The only header check is `X-Requested-With: XMLHttpRequest` in the contact form client code, but the server doesn't verify it. State-mutating endpoints (booking creation, payment initiation, admin operations) are all vulnerable.

**Production Impact:** An attacker can craft a malicious page that, when visited by an authenticated admin, silently creates bookings, modifies content, or deletes data.

**Fix:** Implement one of:
- **SameSite cookies** (if switching from Bearer tokens to cookie-based auth)
- **Double-submit cookie pattern** with a CSRF token
- **Custom header verification** — require `X-Requested-With` on all mutation endpoints and verify server-side

Minimal fix (verify custom header):
```js
// server/middleware/csrf.js
export const csrfProtection = (req, res, next) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
    const xrw = req.headers['x-requested-with'];
    if (xrw !== 'XMLHttpRequest') {
        return res.status(403).json({ error: 'CSRF validation failed' });
    }
    next();
};
// Apply in server/index.js: app.use('/api', csrfProtection);
```

---

### HIGH-02: Patient Routes Use Non-Existent Permission `BOOKINGS_MANAGE`

**File:** `server/routes/patients.js` line 11  
**Risk:** HIGH — Broken access control  
**Root Cause:** `grant(PERMISSIONS.BOOKINGS_MANAGE)` references a permission that does NOT exist in the `PERMISSIONS` object in `auth.js`. `PERMISSIONS.BOOKINGS_MANAGE` evaluates to `undefined`. The `grant()` middleware checks `userPermissions.includes(undefined)` which is always `false`.

**Production Impact:** **ALL patient endpoints return 403 Forbidden for every user**, including superadmins (whose `['*'].includes(undefined)` is also `false`). Patient management is completely broken in production.

**Fix:**
```diff
// server/routes/patients.js
- const authorizePatients = [authMiddleware, grant(PERMISSIONS.BOOKINGS_MANAGE)];
+ const authorizePatients = [authMiddleware, grant(PERMISSIONS.BOOKINGS_EDIT)];
```

Or add the missing permission:
```diff
// server/middleware/auth.js
  PAYMENTS_REFUND: 'payments:refund',
  ADMIN_MANAGE: 'admin:manage',
  SETTINGS_MANAGE: 'settings:manage',
+ BOOKINGS_MANAGE: 'bookings:manage',
```
And add it to the `admin` role array.

---

### HIGH-03: Stripe Webhook Signature Verification Broken

**File:** `server/routes/payments.js` line 21, `server/controllers/paymentsController.js`  
**Risk:** HIGH — Payment fraud  
**Root Cause:** The webhook route applies `express.raw()` AFTER `express.json()` has already parsed the body in `server/index.js` line 85. By the time `express.raw()` runs, `req.body` is already a parsed object, not a raw buffer. Stripe's `constructEvent()` requires the raw body to verify the signature.

Additionally, the Stripe instance is initialized with a placeholder key: `'sk_test_placeholder'` if `STRIPE_SECRET_KEY` is not set — this will silently fail all payment operations.

**Production Impact:** Webhook signature verification will fail, meaning legitimate payment confirmations may be rejected. Or worse, if the verification is skipped, forged webhooks can mark unpaid bookings as "paid".

**Fix:**
```diff
// server/index.js — add raw body preservation BEFORE json parsing
+ app.use('/api/payments/webhook', express.raw({ type: 'application/json' }));
  app.use(express.json({ limit: '10mb' }));

// server/controllers/paymentsController.js
- const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || 'sk_test_placeholder');
+ const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;
+ if (!STRIPE_SECRET_KEY) {
+     console.warn('⚠️  STRIPE_SECRET_KEY not set. Payment features disabled.');
+ }
+ const stripe = STRIPE_SECRET_KEY ? new Stripe(STRIPE_SECRET_KEY) : null;
```

---

### HIGH-04: No Password Strength Validation

**File:** `server/controllers/authController.js` lines 63-66, 124-127  
**Risk:** HIGH  
**Root Cause:** Neither registration nor password change enforces minimum password length, complexity, or common password checks. The seeded default password is `admin123`.

**Fix:**
```diff
+ function validatePassword(password) {
+     if (password.length < 12) return 'Password must be at least 12 characters';
+     if (!/[A-Z]/.test(password)) return 'Password must contain an uppercase letter';
+     if (!/[a-z]/.test(password)) return 'Password must contain a lowercase letter';
+     if (!/[0-9]/.test(password)) return 'Password must contain a number';
+     return null;
+ }

  // In register and changePassword:
+ const passwordError = validatePassword(password || new_password);
+ if (passwordError) {
+     return res.status(400).json({ success: false, error: passwordError });
+ }
```

---

### HIGH-05: No Rate Limiting on Auth Endpoints

**File:** `server/index.js` lines 77-82  
**Risk:** HIGH — Brute force attacks  
**Root Cause:** The global rate limiter allows 1000 requests per 15 minutes per IP across ALL `/api` routes. There is no specific stricter limit on `/api/auth/login` or `/api/auth/register`. An attacker can attempt ~1000 login attempts every 15 minutes.

**Fix:**
```diff
// server/routes/auth.js
+ import rateLimit from 'express-rate-limit';
+ const authLimiter = rateLimit({
+     windowMs: 15 * 60 * 1000,
+     max: 10,
+     message: { success: false, error: 'Too many login attempts. Try again in 15 minutes.' },
+     standardHeaders: true,
+     legacyHeaders: false,
+ });

- router.post('/login', authorizeLogin, enforceAuth, authController.login);
+ router.post('/login', authLimiter, authorizeLogin, enforceAuth, authController.login);
- router.post('/register', authorizeRegister, enforceAuth, authController.register);
+ router.post('/register', authLimiter, authorizeRegister, enforceAuth, authController.register);
```

---

### HIGH-06: No Content-Security-Policy Header

**File:** `server/index.js` lines 24-29  
**Risk:** HIGH — XSS amplification  
**Root Cause:** Helmet is configured with default settings but no explicit CSP. The default Helmet CSP is very permissive. No `script-src`, `style-src`, or `img-src` directives are set.

**Fix:**
```diff
  app.use(
      helmet({
          crossOriginResourcePolicy: { policy: 'cross-origin' },
          crossOriginEmbedderPolicy: false,
+         contentSecurityPolicy: {
+             directives: {
+                 defaultSrc: ["'self'"],
+                 scriptSrc: ["'self'", "'unsafe-inline'", "https://js.stripe.com"],
+                 styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
+                 imgSrc: ["'self'", "data:", "blob:", "https://*.vercel-storage.com", "https://*.public.blob.vercel-storage.com"],
+                 fontSrc: ["'self'", "https://fonts.gstatic.com"],
+                 connectSrc: ["'self'", "https://api.stripe.com", "https://*.sentry.io"],
+                 frameSrc: ["'self'", "https://js.stripe.com", "https://newassets.hcaptcha.com"],
+             },
+         },
      })
  );
```

---

### HIGH-07: Database Init Errors Silently Swallowed

**File:** `server/index.js` lines 112-118  
**Risk:** HIGH — Silent data corruption  
**Root Cause:** When `initializeDatabase()` fails, `dbReady` is set to `true` anyway. The server continues to accept requests against a potentially broken or uninitialized database.

**Fix:**
```diff
          .catch((err) => {
              console.error('Failed to initialize database:', err.message, err.stack);
              dbInitError = err.message;
-             dbReady = true;
+             // Do NOT mark as ready — let requests fail with 503
+             dbReady = false;
          });
```

And in the middleware:
```diff
  app.use(async (req, res, next) => {
      if (!dbReady) {
          await ensureDbReady();
      }
+     if (!dbReady) {
+         return res.status(503).json({ error: 'Database initialization failed', detail: dbInitError });
+     }
      next();
  });
```

---

## 3. MEDIUM Issues

### MED-01: CORS Allows All Vercel Preview Deployments

**File:** `server/index.js` line 61  
**Risk:** MEDIUM  
**Root Cause:** `if (/\.vercel\.app$/.test(origin))` allows ANY `*.vercel.app` domain, not just your project's previews. Any attacker with a Vercel account can create `evil.vercel.app` and make cross-origin requests to your API.

**Fix:**
```diff
- if (/\.vercel\.app$/.test(origin)) {
+ if (/^https:\/\/amc-vision[a-z0-9-]*\.vercel\.app$/.test(origin) ||
+     /^https:\/\/artmedicalcenter-vision[a-z0-9-]*\.vercel\.app$/.test(origin)) {
```

---

### MED-02: CI Pipeline References Non-Existent Scripts

**File:** `.github/workflows/ci.yml` lines 89, 127  
**Risk:** MEDIUM — CI always fails  
**Root Cause:** CI calls `npm run format:check` and `npm run test:coverage` but neither script exists in `package.json`. The CI pipeline will fail on every run.

**Fix:**
```diff
// package.json scripts
+ "format:check": "prettier --check .",
+ "test:coverage": "vitest run --coverage",
```

---

### MED-03: Duplicate Static File Mounts

**File:** `server/index.js` lines 89-90 and 137-138  
**Risk:** MEDIUM — Confusion, potential bypass  
**Root Cause:** `/uploads` and `/media` are mounted twice as static directories — once before the request logger (line 89-90) and once after (line 137-138). The first mount serves files before any logging or auth middleware runs.

**Fix:** Remove the first duplicate mount (lines 89-90).

---

### MED-04: No Database Migration System

**Risk:** MEDIUM  
**Root Cause:** The `server/migrations/` directory is empty. All schema changes are done via `CREATE TABLE IF NOT EXISTS` in `database.js`. This means:
- Column additions to existing tables are never applied
- Column type changes are impossible
- The schema can silently drift between environments

**Fix:** Implement a migration system (e.g., `node-pg-migrate` or `knex migrate`). At minimum, add `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` statements for any columns added after initial deployment.

---

### MED-05: `initializeDatabase()` Runs Without Transaction

**File:** `server/config/database.js` lines 96-856  
**Risk:** MEDIUM  
**Root Cause:** The entire DDL + seeding block runs as individual statements without a wrapping transaction. If the server crashes mid-initialization, the database can be left in a partial state (e.g., tables created but no indexes, or partial seed data).

**Fix:** Wrap the entire init in a transaction:
```diff
  const client = await pool.connect();
  try {
+     await client.query('BEGIN');
      // ... all DDL and seeding ...
+     await client.query('COMMIT');
  } catch (error) {
+     await client.query('ROLLBACK');
      console.error('Database initialization error:', error.message);
  } finally {
      client.release();
  }
```

---

### MED-06: Unused Dependencies Bloating Bundle

**Risk:** MEDIUM — Bundle size, attack surface  
**Root Cause:** Several large dependencies in `dependencies` (not `devDependencies`) are unused or barely used:

| Package | Size (gzip) | Usage |
|---------|-------------|-------|
| `dicom-parser` | ~60kb | **Zero imports** in `src/` |
| `three-mesh-bvh` | ~40kb | **Zero imports** in `src/` |
| `@react-three/postprocessing` | ~80kb | **Zero imports** in `src/` |
| `color-space` | ~15kb | **Zero imports** in `src/` (replaced by oklch utils) |
| `@stripe/react-stripe-js` + `@stripe/stripe-js` | ~50kb | Only used in 1 file (`PaymentStep.tsx`) — should be lazy loaded |
| `@opentelemetry/*` (5 packages) | ~200kb | Only used in `instrumentation.node.ts` — server-side only, should not be in client deps |

**Fix:** Move server-only deps to a separate `server/package.json` or mark them as external. Remove unused packages:
```bash
npm uninstall dicom-parser three-mesh-bvh @react-three/postprocessing color-space
```

---

### MED-07: `@sentry/react` in devDependencies

**File:** `package.json` line 88  
**Risk:** MEDIUM  
**Root Cause:** `@sentry/react` is in `devDependencies` but is dynamically imported in production code (`src/main.tsx` line 19, `src/lib/sentry.ts`). On Vercel, `npm ci` with `--omit=dev` (or Vercel's default) will NOT install it, causing a runtime crash when error tracking is enabled.

**Fix:**
```bash
npm install @sentry/react  # moves to dependencies
```

---

### MED-08: Health Endpoint Leaks Internal State

**File:** `server/index.js` lines 161-169  
**Risk:** MEDIUM  
**Root Cause:** The `/health` endpoint exposes `dbInitError` (full error message), `hasDbUrl` (whether DATABASE_URL is set), and `isVercel` (deployment platform). This is information disclosure.

**Fix:**
```diff
  app.get('/health', (req, res) => {
      res.json({
          status: dbReady ? 'ok' : 'degraded',
          timestamp: new Date().toISOString(),
-         dbReady,
-         dbInitError: dbInitError || null,
-         hasDbUrl: !!process.env.DATABASE_URL,
-         isVercel: !!process.env.VERCEL,
      });
  });
```

---

### MED-09: Payment Operations Not Transactional

**File:** `server/controllers/paymentsController.js` lines 10-41, 98-147  
**Risk:** MEDIUM  
**Root Cause:** `handlePaymentSuccess` updates `bookings` and `payments` tables in separate queries without a transaction. If the second query fails, the booking is marked "confirmed" but the payment record still shows "pending".

Similarly, `createPaymentIntent` updates the booking and creates a payment record without a transaction.

**Fix:** Wrap in transactions as done in other controllers.

---

### MED-10: `boxShadow` and `gradientColorStops` Use Safari-Incompatible Syntax

**File:** `tailwind.config.js` lines 179-189  
**Risk:** MEDIUM  
**Root Cause:** Despite the extensive Safari fix for color utilities (using `rgba(var(--x-rgb), alpha)`), the `boxShadow` and `gradientColorStops` extensions still use `hsl(var(--primary) / 0.4)` and `hsl(var(--accent) / 0.8)` — the exact syntax that was identified as broken in Safari 13-15.

**Fix:** Convert to `rgba()` syntax:
```diff
  boxShadow: {
-     primary: '0 10px 40px -10px hsl(var(--primary) / 0.4)',
+     primary: '0 10px 40px -10px rgba(var(--primary-rgb), 0.4)',
```

---

## 4. LOW Issues

### LOW-01: 183 `console.log/warn/error` Calls in Frontend Source

**Risk:** LOW (mitigated by terser `pure_funcs`)  
**Root Cause:** 183 console statements across 61 `.ts/.tsx` files. Terser is configured to strip `console.log`, `console.info`, `console.debug` but NOT `console.warn` or `console.error`. These will appear in production browser consoles.

**Fix:** Add `console.warn` to `pure_funcs` or wrap in `__DEV__` guards:
```diff
  pure_funcs: ['console.log', 'console.info', 'console.debug'],
```
Keep `console.error` for genuine error reporting but audit each `console.warn` for information leakage.

---

### LOW-02: 78 `any` Type Usages in Frontend

**Risk:** LOW (per TS-001 rule, should be `hard_fail`)  
**Root Cause:** 78 instances of `: any` or `as any` across 16 files. Most are in `instrumentation.node.ts` (42), utility files, and admin components.

**Fix:** Gradually type these. Priority files: `ContextualObjectEditor.tsx` (5), `BookingManager.tsx` (2), `StaffManager.tsx` (1).

---

### LOW-03: `chunkSizeWarningLimit` Set to 1000kb

**File:** `vite.config.ts` line 224  
**Risk:** LOW  
**Root Cause:** The warning limit is raised to 1000kb to suppress warnings rather than fixing the underlying large chunks. This masks genuine bundle bloat.

**Fix:** Lower to 500kb and address any warnings by splitting large chunks.

---

### LOW-04: `.env.production` Has Vercel Preview URL, Not Production Domain

**File:** `.env.production` line 9  
**Risk:** LOW  
**Root Cause:** `VITE_SITE_URL=https://artmedicalcenter-vision.vercel.app` instead of the production domain. This affects canonical URLs, OG tags, and sitemap generation.

**Fix:**
```diff
- VITE_SITE_URL=https://artmedicalcenter-vision.vercel.app
+ VITE_SITE_URL=https://artmedicalcenter.eu
```

---

### LOW-05: `index.html` Hardcodes `artmedicalcenter.eu` Domain

**File:** `index.html` lines 68-96  
**Risk:** LOW  
**Root Cause:** Canonical URLs, hreflang, OG tags, and Twitter cards all hardcode `artmedicalcenter.eu`. If the production domain changes, these become stale. They should be dynamically set via `react-helmet-async` per page.

---

### LOW-06: No Rollback Strategy Documented

**Risk:** LOW  
**Root Cause:** No documented rollback procedure. Vercel supports instant rollbacks via dashboard, but there's no automated rollback on failed health checks, no blue-green deployment, and no database rollback scripts.

---

### LOW-07: Stale Documentation Files

**Risk:** LOW  
**Root Cause:** 30+ markdown files in the project root (`PHASE_4_COMPLETION.md`, `PHASE_5_COMPLETION.md`, `OPTIMIZATION_COMPLETE.md`, etc.) that are outdated implementation notes, not user-facing docs. They clutter the workspace and may contain stale information.

---

### LOW-08: `webcord.deb` (88MB) in Repository Root

**File:** `webcord.deb`  
**Risk:** LOW  
**Root Cause:** An 88MB Debian package file is in the project root. If committed to git, it bloats the repository permanently.

---

## 5. Prioritized Implementation Roadmap

### Phase 1: Emergency Security Fixes (Day 1)

| # | Issue | Effort | Impact |
|---|-------|--------|--------|
| 1 | CRIT-01: Rotate Blob token | 10 min | Prevents data theft |
| 2 | CRIT-02: Fail on missing JWT_SECRET | 5 min | Prevents auth bypass |
| 3 | CRIT-03: Lock down registration | 30 min | Prevents privilege escalation |
| 4 | CRIT-04: Disable prod admin seeding | 15 min | Prevents default cred attack |
| 5 | CRIT-05: Sanitize news HTML | 5 min | Prevents stored XSS |
| 6 | CRIT-06: Escape contact email HTML | 15 min | Prevents email injection |

### Phase 2: High-Priority Hardening (Week 1)

| # | Issue | Effort |
|---|-------|--------|
| 7 | HIGH-02: Fix BOOKINGS_MANAGE permission | 5 min |
| 8 | HIGH-05: Auth rate limiting | 20 min |
| 9 | HIGH-04: Password strength validation | 30 min |
| 10 | HIGH-07: Don't swallow DB init errors | 10 min |
| 11 | HIGH-03: Fix Stripe webhook raw body | 30 min |
| 12 | HIGH-06: Add CSP headers | 45 min |
| 13 | HIGH-01: CSRF protection | 1 hr |

### Phase 3: Medium-Priority Fixes (Week 2-3)

| # | Issue | Effort |
|---|-------|--------|
| 14 | MED-01: Restrict CORS preview domains | 10 min |
| 15 | MED-02: Add missing CI scripts | 10 min |
| 16 | MED-03: Remove duplicate static mounts | 5 min |
| 17 | MED-06: Remove unused dependencies | 15 min |
| 18 | MED-07: Move Sentry to dependencies | 5 min |
| 19 | MED-08: Strip health endpoint info | 10 min |
| 20 | MED-09: Transaction-wrap payment ops | 30 min |
| 21 | MED-10: Fix Safari shadow/gradient syntax | 20 min |
| 22 | MED-05: Transaction-wrap DB init | 20 min |

### Phase 4: Polish & Optimization (Week 4+)

| # | Issue | Effort |
|---|-------|--------|
| 23 | MED-04: Implement migration system | 4 hr |
| 24 | LOW-01: Audit console statements | 1 hr |
| 25 | LOW-02: Eliminate `any` types | 2 hr |
| 26 | LOW-04: Fix production site URL | 5 min |
| 27 | LOW-06: Document rollback strategy | 1 hr |
| 28 | LOW-07/08: Clean up stale files | 30 min |

---

## 6. Production Hardening Checklist

### Security
- [ ] Rotate Vercel Blob token
- [ ] Set strong `JWT_SECRET` in Vercel env vars
- [ ] Lock down `/api/auth/register` endpoint
- [ ] Disable default admin seeding in production
- [ ] Sanitize all `dangerouslySetInnerHTML` with DOMPurify
- [ ] Escape HTML in email templates
- [ ] Add CSRF protection middleware
- [ ] Add auth rate limiting (10 req/15min on login)
- [ ] Add password strength requirements (12+ chars)
- [ ] Add Content-Security-Policy header
- [ ] Restrict CORS to project-specific Vercel domains
- [ ] Fix `BOOKINGS_MANAGE` → `BOOKINGS_EDIT` permission
- [ ] Verify Stripe webhook signature with raw body
- [ ] Strip sensitive info from `/health` endpoint

### Database
- [ ] Wrap DB init in transaction
- [ ] Wrap payment operations in transactions
- [ ] Implement migration system
- [ ] Don't mark `dbReady=true` on init failure
- [ ] Set `STRIPE_SECRET_KEY` in production (or disable payments)

### Build & Deploy
- [ ] Add missing CI scripts (`format:check`, `test:coverage`)
- [ ] Move `@sentry/react` to `dependencies`
- [ ] Remove unused deps (`dicom-parser`, `three-mesh-bvh`, `@react-three/postprocessing`, `color-space`)
- [ ] Fix `VITE_SITE_URL` in `.env.production`
- [ ] Remove duplicate static file mounts
- [ ] Remove `webcord.deb` from repo
- [ ] Clean up 30+ stale markdown files

### Monitoring
- [ ] Set `VITE_SENTRY_DSN` in production
- [ ] Verify Sentry is in `dependencies` (not `devDependencies`)
- [ ] Add structured logging (replace `console.log` with winston/pino)
- [ ] Add uptime monitoring for `/health` endpoint
- [ ] Document rollback procedure

---

## 7. Production Readiness Score

| Category | Weight | Score | Weighted |
|----------|--------|-------|----------|
| **Security** | 30% | 25/100 | 7.5 |
| **Reliability** | 20% | 45/100 | 9.0 |
| **Data Integrity** | 15% | 50/100 | 7.5 |
| **Build & Deploy** | 10% | 65/100 | 6.5 |
| **Performance** | 10% | 70/100 | 7.0 |
| **Monitoring** | 10% | 30/100 | 3.0 |
| **Code Quality** | 5% | 60/100 | 3.0 |

### **Overall Production Readiness Score: 43/100**

### Score Breakdown Rationale

**Security (25/100):** 6 critical vulnerabilities including open admin registration, default credentials, XSS, missing CSRF, weak JWT secret fallback. The auth system is fundamentally compromised until these are fixed.

**Reliability (45/100):** DB init errors are swallowed, Stripe webhook verification is broken, patient routes are non-functional due to missing permission. The happy path works but edge cases crash silently.

**Data Integrity (50/100):** Some controllers use transactions correctly, but payment operations and DB init do not. No migration system means schema drift is inevitable.

**Build & Deploy (65/100):** Vite config is well-optimized with good chunking strategy, terser config strips debug logs, source maps disabled. CI exists but references non-existent scripts. No rollback documentation.

**Performance (70/100):** Good code splitting, lazy loading, compression plugins, preload hints, Safari compatibility. Three.js and heavy deps are properly chunked. Some unused large deps inflate the bundle.

**Monitoring (30/100):** Sentry integration exists but is in `devDependencies` (won't install in prod). No structured logging. Health endpoint leaks info. No uptime monitoring configured.

**Code Quality (60/100):** TypeScript strict mode enabled, ESLint configured, Prettier in place. 78 `any` usages, `exhaustive-deps` disabled, some files have relaxed rules. Good test infrastructure but coverage unknown.

---

> **Verdict:** The application is **NOT production-ready**. The 6 critical security issues (especially CRIT-02 + CRIT-03 combined = unauthenticated admin takeover) must be resolved before any public deployment. Phase 1 fixes can be completed in a single day and would raise the score to ~65/100. Completing Phase 2 would bring it to ~80/100.
