import createMiddleware from 'next-intl/middleware';

export default createMiddleware({
    locales: ['pl', 'en', 'de'],
    defaultLocale: 'pl',
    localeDetection: true,
});

export const config = {
    matcher: ['/((?!api|_next|.*\\..*).*)'],
};
