import { defineRouting } from 'next-intl/routing';

export const routing = defineRouting({
    locales: ['pl', 'en', 'de'],
    defaultLocale: 'pl',
    localePrefix: 'always',
    pathnames: {
        '/aktualnosci': '/news',
        '/aktualnosci/[slug]': '/news/[slug]',
        '/zabiegi': '/procedures',
        '/zabiegi/[slug]': '/procedures/[slug]',
        '/dla-pacjentow': '/patients',
        '/dla-pacjentow/[slug]': '/patients/[slug]',
        '/zespol': '/team',
        '/zespol/[slug]': '/team/[slug]',
    },
});
