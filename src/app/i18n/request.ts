import { getRequestConfig } from 'next-intl/server';
import { routing } from './routing';

export default getRequestConfig(async ({ requestLocale }) => {
    const requested = await requestLocale;
    const locale: string =
        requested && routing.locales.includes(requested as 'pl' | 'en' | 'de')
            ? requested
            : routing.defaultLocale;

    return {
        locale,
        messages: (await import(`../../i18n/locales/${locale}.json`)).default,
    };
});
