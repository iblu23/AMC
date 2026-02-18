'use client';

import { useTranslations } from 'next-intl';
import Link from 'next/link';
import TestimonialCarousel from '@/components/TestimonialCarousel';

export default function HomePage() {
    const t = useTranslations();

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
                        {[
                            { key: 'aestheticMedicine', icon: '✨' },
                            { key: 'cosmeticSurgery', icon: '🏥' },
                            { key: 'generalSurgery', icon: '⚕️' },
                            { key: 'orthopedics', icon: '🦴' },
                            { key: 'aestheticGynecology', icon: '🌸' },
                            { key: 'laryngology', icon: '👂' },
                        ].map((specialty) => (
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

            {/* Testimonials Section */}
            <TestimonialCarousel />
        </main>
    );
}
