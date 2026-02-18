import { NextIntlClientProvider } from 'next-intl';
import { getMessages, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import LocaleShell from '@/components/LocaleShell';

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
        <html lang={locale} suppressHydrationWarning>
            <body className="min-h-screen bg-transparent text-foreground selection:bg-primary/20 selection:text-primary transition-colors duration-300 relative">
                <NextIntlClientProvider messages={messages}>
                    <LocaleShell>{children}</LocaleShell>
                </NextIntlClientProvider>
            </body>
        </html>
    );
}
