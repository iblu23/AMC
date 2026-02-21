/**
 * NEXT.JS PREP: Locale Layout
 * Replaces: i18n provider wrapping in App.tsx
 * 
 * MIGRATION NOTES:
 * - next-intl provides NextIntlClientProvider here
 * - Load messages from messages/{locale}.json
 * - LandingHeader, Footer, Partners rendered here (not in each page)
 * - PremiumBackground (3D) loaded with dynamic({ ssr: false })
 * - ChatWidget loaded with dynamic({ ssr: false })
 */

import { notFound } from 'next/navigation';
// import { NextIntlClientProvider } from 'next-intl';
// import { getMessages } from 'next-intl/server';

const locales = ['pl', 'en', 'de'] as const;

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!locales.includes(locale as (typeof locales)[number])) {
    notFound();
  }

  // const messages = await getMessages();

  return (
    // <NextIntlClientProvider messages={messages}>
    //   <LandingHeader />
    //   <main id="main-content">{children}</main>
    //   <Partners />
    //   <Footer />
    //   <ChatWidget />
    // </NextIntlClientProvider>
    <>{children}</>
  );
}
