import { NextIntlClientProvider } from 'next-intl';
import { getMessages, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import localFont from 'next/font/local';
import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import LocaleShell from '@/components/LocaleShell';
import { ClinicStructuredData } from '@/components/StructuredData';

const inter = localFont({
    src: [
        { path: '../../../public/fonts/Inter-Light.ttf', weight: '300', style: 'normal' },
        { path: '../../../public/fonts/Inter-Medium.ttf', weight: '500', style: 'normal' },
        { path: '../../../public/fonts/Inter-Bold.ttf', weight: '700', style: 'normal' },
    ],
    variable: '--font-inter',
    display: 'swap',
    preload: true,
});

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

    setRequestLocale(locale);
    const messages = await getMessages();

    return (
        <html lang={locale} className={inter.variable} suppressHydrationWarning>
            <body className="font-sans min-h-screen bg-transparent text-foreground selection:bg-primary/20 selection:text-primary transition-colors duration-300 relative">
                <ClinicStructuredData locale={locale} />
                <NextIntlClientProvider messages={messages}>
                    <LocaleShell>{children}</LocaleShell>
                </NextIntlClientProvider>
                <Analytics />
                <SpeedInsights />
            </body>
        </html>
    );
}
