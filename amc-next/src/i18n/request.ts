import { getRequestConfig } from 'next-intl/server';

export default getRequestConfig(async ({ requestLocale }) => {
  let locale = await requestLocale;
  if (!locale || !['pl', 'en', 'de'].includes(locale)) {
    locale = 'pl';
  }

  const messages = (await import(`../../messages/${locale}.json`)).default;
  const fallback = locale !== 'pl'
    ? (await import(`../../messages/pl.json`)).default
    : undefined;

  return {
    locale,
    messages,
    defaultTranslationValues: {},
    onError(error) {
      // Silently handle missing translations in non-default locales
      if (error.code === 'MISSING_MESSAGE') return;
      console.error(error);
    },
    getMessageFallback({ namespace, key }) {
      // Fall back to Polish translation or the key itself
      if (fallback) {
        try {
          const parts = namespace ? `${namespace}.${key}`.split('.') : [key];
          let val: Record<string, unknown> = fallback;
          for (const p of parts) {
            val = val[p] as Record<string, unknown>;
            if (val === undefined) break;
          }
          if (typeof val === 'string') return val;
        } catch {}
      }
      return key;
    },
  };
});
