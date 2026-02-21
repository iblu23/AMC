import createMiddleware from 'next-intl/middleware';
import { routing } from './src/app/i18n/routing';

export default createMiddleware(routing);

export const config = {
    matcher: [
        '/((?!_next|_vercel|api|favicon\\.ico|favicon\\.png|robots\\.txt|sitemap\\.xml|manifest\\.json|sw\\.js|workbox-.*\\.js|.*\\.(?:png|jpg|jpeg|gif|webp|avif|svg|ico|woff|woff2|ttf|otf|mp4|mp3|pdf)).*)',
    ],
};
