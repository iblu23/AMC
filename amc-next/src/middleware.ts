import createIntlMiddleware from 'next-intl/middleware';
import { NextResponse, type NextRequest } from 'next/server';

const intlMiddleware = createIntlMiddleware({
  locales: ['pl', 'en', 'de'],
  defaultLocale: 'pl',
  localeDetection: true,
});

const SECURITY_HEADERS: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Strict-Transport-Security': 'max-age=63072000; includeSubDomains; preload',
};

function applyHeaders(response: NextResponse): NextResponse {
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    response.headers.set(key, value);
  }
  return response;
}

export default function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Skip for API routes, static files, and admin
  if (pathname.startsWith('/api/') || pathname.startsWith('/_next/') || pathname.includes('.')) {
    const response = NextResponse.next();
    return applyHeaders(response);
  }

  // Admin route protection via JWT cookie
  if (pathname.startsWith('/admin') && !pathname.startsWith('/admin/login')) {
    const token = request.cookies.get('admin_token')?.value;
    const authHeader = request.headers.get('authorization');
    if (!token && !authHeader) {
      return NextResponse.redirect(new URL('/admin/login', request.url));
    }
  }

  // Admin routes don't need i18n
  if (pathname.startsWith('/admin')) {
    const response = NextResponse.next();
    return applyHeaders(response);
  }

  // Apply i18n middleware for public routes
  const response = intlMiddleware(request);
  return applyHeaders(response as NextResponse);
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon\\.png|fonts/|images/|icons/|partners/).*)'],
};
