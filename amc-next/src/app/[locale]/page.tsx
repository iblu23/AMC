import { Suspense } from 'react';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import type { Metadata } from 'next';

const TestimonialCarousel = dynamic(() => import('@/components/TestimonialCarousel'));

export const revalidate = 3600;

interface Props {
    params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale });

    const localeMap: Record<string, string> = { pl: 'pl_PL', en: 'en_US', de: 'de_DE' };

    return {
        title: t('hero.tagline') + ' — Art Medical Center',
        description: t('hero.description'),
        alternates: {
            canonical: `/${locale}`,
            languages: { pl: '/pl', en: '/en', de: '/de' },
        },
        openGraph: {
            title: 'Art Medical Center — ' + t('hero.tagline'),
            description: t('hero.description'),
            locale: localeMap[locale] || 'pl_PL',
        },
    };
}

export default async function HomePage({ params }: Props) {
    const { locale } = await params;
    setRequestLocale(locale);
    const t = await getTranslations({ locale });

    const specialties = [
        { key: 'aestheticMedicine', icon: '✨' },
        { key: 'cosmeticSurgery', icon: '🏥' },
        { key: 'generalSurgery', icon: '⚕️' },
        { key: 'orthopedics', icon: '🦴' },
        { key: 'aestheticGynecology', icon: '🌸' },
        { key: 'laryngology', icon: '👂' },
    ];

    return (
        <main className="relative z-10">
            {/* Hero Section */}
            <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
                <div className="container mx-auto px-4 text-center relative z-10">
                    <p className="text-sm uppercase tracking-[0.3em] text-primary/80 mb-4 font-medium">
                        {t('hero.tagline')}
                    </p>
                    <h1 className="text-5xl md:text-6xl lg:text-7xl font-semibold mb-6">
                        {t('hero.headline.line1Start')}{' '}
                        <span className="text-gradient">{t('hero.headline.highlight')}</span>
                        <br />
                        {t('hero.headline.line2')}
                    </h1>
                    <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed">
                        {t('hero.description')}
                    </p>
                    <div className="flex flex-col sm:flex-row gap-4 justify-center">
                        <Link
                            href="/konsultacja"
                            className="inline-flex items-center justify-center px-8 py-4 bg-primary text-primary-foreground rounded-full font-semibold text-lg shadow-primary hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5"
                        >
                            {t('hero.primaryCta')}
                        </Link>
                        <Link
                            href="/nasze-centrum"
                            className="inline-flex items-center justify-center px-8 py-4 border-2 border-primary/30 text-primary rounded-full font-semibold text-lg hover:bg-primary/5 transition-all duration-300"
                        >
                            {t('hero.secondaryCta')}
                        </Link>
                    </div>
                </div>
            </section>

            {/* Specialties Section */}
            <section className="py-20 relative">
                <div className="container mx-auto px-4">
                    <div className="text-center mb-16">
                        <h2 className="text-3xl md:text-4xl font-semibold mb-4">
                            {t('home.about.title')}
                        </h2>
                        <p className="text-muted-foreground max-w-2xl mx-auto">
                            {t('home.about.description')}
                        </p>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
                        {specialties.map((specialty) => (
                            <div
                                key={specialty.key}
                                className="panel-glass-hover rounded-2xl p-6 text-center border border-border/30"
                            >
                                <div className="text-3xl mb-3">{specialty.icon}</div>
                                <p className="text-sm font-semibold text-foreground">
                                    {t(`home.specialties.${specialty.key}`)}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Testimonials Section — client component for carousel interactivity */}
            <Suspense
                fallback={
                    <section className="py-20">
                        <div className="container mx-auto px-4 flex items-center justify-center h-48">
                            <div className="animate-pulse text-muted-foreground">
                                Ładowanie opinii...
                            </div>
                        </div>
                    </section>
                }
            >
                <TestimonialCarousel />
            </Suspense>
        </main>
    );
}
