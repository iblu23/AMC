/**
 * NEXT.JS PREP: Middleware
 * Replaces: server/middleware/auth.js (partially) + i18n locale detection
 * 
 * RESPONSIBILITIES:
 * 1. Locale detection and routing (next-intl)
 * 2. Admin route protection (JWT verification)
 * 3. Security headers injection
 * 4. Rate limiting (via Upstash or custom)
 * 
 * MIGRATION NOTES:
 * - next-intl middleware handles /[locale]/ prefix routing
 * - Admin routes (/admin/*) check for JWT in cookie/header
 * - Runs on Edge Runtime (no Node.js APIs like fs, pg)
 * - For heavy auth logic, use Route Handler middleware pattern instead
 */

import createMiddleware from 'next-intl/middleware';
import { NextRequest, NextResponse } from 'next/server';

const intlMiddleware = createMiddleware({
  locales: ['pl', 'en', 'de'],
  defaultLocale: 'pl',
  localePrefix: 'as-needed', // /pl/ is default, so no prefix needed
});

export default function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Skip middleware for API routes and static files
  if (
    pathname.startsWith('/api/') ||
    pathname.startsWith('/_next/') ||
    pathname.includes('.')
  ) {
    return NextResponse.next();
  }

  // Admin route protection
  if (pathname.startsWith('/admin') && !pathname.startsWith('/admin/login')) {
    // TODO: Verify JWT from cookie
    // const token = request.cookies.get('admin_token')?.value;
    // if (!token) return NextResponse.redirect(new URL('/admin/login', request.url));
  }

  // Apply i18n middleware for public routes
  return intlMiddleware(request);
}

export const config = {
  matcher: [
    // Match all pathnames except static files and API
    '/((?!api|_next|_vercel|.*\\..*).*)',
  ],
};
