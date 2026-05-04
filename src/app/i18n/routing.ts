import { defineRouting } from 'next-intl/routing';

/**
 * Locale-aware pathname mapping.
 *
 * Using per-locale records rather than a flat string (e.g. '/news') prevents
 * an infinite redirect loop between next.config.ts permanent redirects and the
 * next-intl middleware:
 *
 *   Flat-string '/news' → all locales treated as canonical '/news'
 *   → intl redirects /pl/aktualnosci → /pl/news (307)
 *   → next.config.ts redirects /pl/news → /pl/aktualnosci (301)
 *   → infinite cycle (Safari ERR_TOO_MANY_REDIRECTS)
 *
 * With per-locale records:
 *   - pl locale: /zabiegi, /aktualnosci, /dla-pacjentow, /zespol are canonical
 *     → intl makes NO redirect for Polish URLs → no conflict with next.config.ts
 *   - en/de locale: /procedures, /news, /patients, /team are canonical
 *     → intl redirects the Polish-style URL to the English one (1 hop)
 *     → next.config.ts handles the reverse direction (1 hop)
 */
export const routing = defineRouting({
    locales: ['pl', 'en', 'de'],
    defaultLocale: 'pl',
    localePrefix: 'always',
    pathnames: {
        '/aktualnosci': {
            pl: '/aktualnosci',
            en: '/news',
            de: '/news',
        },
        '/aktualnosci/[slug]': {
            pl: '/aktualnosci/[slug]',
            en: '/news/[slug]',
            de: '/news/[slug]',
        },
        '/zabiegi': {
            pl: '/zabiegi',
            en: '/procedures',
            de: '/procedures',
        },
        '/zabiegi/[slug]': {
            pl: '/zabiegi/[slug]',
            en: '/procedures/[slug]',
            de: '/procedures/[slug]',
        },
        '/dla-pacjentow': {
            pl: '/dla-pacjentow',
            en: '/patients',
            de: '/patients',
        },
        '/dla-pacjentow/[slug]': {
            pl: '/dla-pacjentow/[slug]',
            en: '/patients/[slug]',
            de: '/patients/[slug]',
        },
        '/zespol': {
            pl: '/zespol',
            en: '/team',
            de: '/team',
        },
        '/zespol/[slug]': {
            pl: '/zespol/[slug]',
            en: '/team/[slug]',
            de: '/team/[slug]',
        },
    },
});
