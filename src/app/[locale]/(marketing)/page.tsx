/* eslint-disable react-refresh/only-export-components */
import type { Metadata } from 'next';
import dynamic from 'next/dynamic';
import { getTranslations } from 'next-intl/server';
import DeferredHomeSections from '@/components/DeferredHomeSections';
import { PARTNER_LOGOS } from '@/components/home/partnerLogosData';
import { CriticalSection, CriticalSectionStyles } from '@/components/performance/CriticalSection';
import { LandingPreloadHints } from '@/components/performance/LandingPreloadHints';
import {
    buildMedicalClinicSchema,
    buildWebSiteSchema,
    buildOrganizationSchema,
    buildLocalBusinessSchema,
    buildPhysicianSchema,
} from '@/lib/medicalSchema';
import { serializeJsonLd } from '@/lib/jsonLd';
import { generatePageMetadata } from '@/lib/generatePageMetadata';
import { applyPageSeoOverride } from '@/lib/pageSeoOverrides';
import { loadPageSeoOverride } from '@/lib/pageSeoOverrides.server';
import { DOCTORS, SEO_CONFIG } from '@/lib/seoConfig';

export const experimental_ppr = true;
const PAGE_METADATA_FETCH_TIMEOUT_MS = 180;

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number, fallback: T): Promise<T> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
        return await Promise.race<T>([
            promise,
            new Promise<T>((resolve) => {
                timer = setTimeout(() => resolve(fallback), timeoutMs);
            }),
        ]);
    } catch {
        return fallback;
    } finally {
        if (timer) clearTimeout(timer);
    }
}

/**
 * Hero is a client component but is the primary above-the-fold content.
 * It must load eagerly (not ssr: false) so the HTML is server-rendered.
 * Framer-motion animations inside Hero hydrate after JS loads.
 */
const Hero = dynamic(() => import('@/components/Hero'), {
    loading: () => (
        <section
            className="relative isolate min-h-screen flex items-center justify-center pt-32 pb-20"
            aria-label="Loading hero"
        >
            <div className="max-w-[1600px] mx-auto px-4 sm:px-6 text-center">
                <div className="rounded-[2.5rem] bg-gradient-to-br from-white/45 via-white/30 to-white/40 backdrop-blur-[24px] shadow-2xl border border-white/30 p-10 sm:p-12 md:p-16 animate-pulse">
                    <div className="h-16 w-16 mx-auto rounded-2xl bg-white/60 mb-8" />
                    <div className="h-12 w-3/4 mx-auto rounded bg-white/40 mb-4" />
                    <div className="h-8 w-1/2 mx-auto rounded bg-white/30 mb-6" />
                    <div className="h-5 w-2/3 mx-auto rounded bg-white/20" />
                </div>
            </div>
        </section>
    ),
});

/**
 * One client async boundary for gallery + partners; featured/news/testimonials
 * are server children to avoid pulling `next/headers` into the client bundle.
 */
const HomeMarketingBelowHero = dynamic(() => import('@/components/home/HomeMarketingBelowHero'), {
    loading: () => (
        <div aria-label="Loading page sections" aria-busy="true">
            <section
                className="bg-transparent relative z-10 contain-content min-h-[560px] sm:min-h-[640px] lg:min-h-[720px]"
                style={{ paddingTop: 0 }}
            >
                <div className="max-w-[1600px] mx-auto px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 2xl:px-20">
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[55%_45%] xl:grid-cols-[56%_44%] xl:gap-8">
                        <div className="min-h-[360px] sm:min-h-[440px] lg:min-h-[560px] rounded-3xl bg-gradient-to-br from-white/35 via-white/22 to-white/30 animate-pulse" />
                        <div className="min-h-[300px] sm:min-h-[380px] lg:min-h-[520px] rounded-3xl bg-gradient-to-br from-white/35 via-white/22 to-white/30 animate-pulse" />
                    </div>
                </div>
            </section>
            <section className="relative z-10 py-14" aria-label="Loading content sections">
                <div className="max-w-[1600px] mx-auto px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 2xl:px-20">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="min-h-[180px] rounded-3xl bg-gradient-to-br from-white/35 via-white/24 to-white/32 border border-white/25 animate-pulse" />
                        <div className="min-h-[180px] rounded-3xl bg-gradient-to-br from-white/35 via-white/24 to-white/32 border border-white/25 animate-pulse" />
                    </div>
                </div>
            </section>
            <section className="relative z-10 py-12" aria-label="Loading partners section">
                <div className="max-w-[1600px] mx-auto px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 2xl:px-20">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="h-20 rounded-2xl bg-gradient-to-br from-white/30 via-white/20 to-white/30 border border-white/20 animate-pulse" />
                        <div className="h-20 rounded-2xl bg-gradient-to-br from-white/30 via-white/20 to-white/30 border border-white/20 animate-pulse" />
                        <div className="h-20 rounded-2xl bg-gradient-to-br from-white/30 via-white/20 to-white/30 border border-white/20 animate-pulse" />
                        <div className="h-20 rounded-2xl bg-gradient-to-br from-white/30 via-white/20 to-white/30 border border-white/20 animate-pulse" />
                    </div>
                </div>
            </section>
        </div>
    ),
});

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    const override = await withTimeout(
        loadPageSeoOverride('home', locale),
        PAGE_METADATA_FETCH_TIMEOUT_MS,
        null
    );
    return generatePageMetadata(
        applyPageSeoOverride(
            {
                title: 'Plastic Surgery Poland | Luxury Plastic Surgery Europe | Szczecin',
                description:
                    'Plastic surgery Poland authority page for international and domestic patients. Luxury plastic surgery Europe pathways in Szczecin with breast augmentation, facelift, rhinoplasty, and body contouring planning.',
                canonical: '/',
                keywords: [
                    'plastic surgery poland',
                    'luxury plastic surgery europe',
                    'plastic surgery szczecin',
                    'luxury plastic surgery poland',
                    'aesthetic medicine',
                    'rhinoplasty Europe',
                    'breast augmentation Poland',
                    'chirurgia plastyczna',
                    'medycyna estetyczna Szczecin',
                ],
                locale,
            },
            override
        )
    );
}

const schemas = [
    buildMedicalClinicSchema(),
    buildWebSiteSchema(),
    buildOrganizationSchema(),
    buildLocalBusinessSchema(),
    {
        '@context': 'https://schema.org',
        '@type': 'MedicalBusiness',
        '@id': `${SEO_CONFIG.siteUrl}/#medical-business`,
        name: SEO_CONFIG.clinic.name,
        url: SEO_CONFIG.siteUrl,
        areaServed: [
            { '@type': 'Country', name: 'Poland' },
            { '@type': 'Country', name: 'Germany' },
            { '@type': 'Country', name: 'United Kingdom' },
            { '@type': 'Country', name: 'United States' },
        ],
        medicalSpecialty: ['Plastic Surgery', 'Aesthetic Medicine'],
    },
    buildPhysicianSchema(DOCTORS[0]),
    // NOTE: AggregateRating + Review rich results MUST only emit when:
    //   1. Real patient reviews are visible on the page (matching the schema emission)
    //   2. itemReviewed is set to a specific entity (#medical-clinic for homepage)
    //   3. reviewCount is ≥ 1 and backed by getLocationTestimonials() or equivalent
    // Currently, homepage does not display global testimonials, so no AggregateRating is emitted.
    // When homepage testimonials carousel is implemented, fetch visible reviews and emit here.
];

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
    const { locale: _locale } = await params;
    const t = await getTranslations();
    const partnerCopy = {
        label: t('partners.label'),
        title: t('partners.title'),
        description: t('partners.description'),
    };

    return (
        <div className="pt-0">
            <CriticalSectionStyles />
            <LandingPreloadHints />

            {schemas.map((schema, i) => (
                <script
                    key={i}
                    suppressHydrationWarning
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }}
                />
            ))}

            {/* Above-fold: CSS-only reveal, no framer-motion in critical path */}
            <CriticalSection>
                <Hero
                    locale={_locale === 'en' || _locale === 'de' ? _locale : 'pl'}
                    headlineLine1Start={t('hero.headline.line1Start')}
                    headlineHighlight={t('hero.headline.highlight')}
                    headlineLine2={t('hero.headline.line2').trim()}
                    description={t('hero.description')}
                    primaryCta={t('hero.primaryCta')}
                    secondaryCta={t('hero.secondaryCta')}
                />
            </CriticalSection>

            {/* Below-fold: single async boundary — children still use IO / idle deferral.
                content-visibility: auto (via .content-defer) skips off-screen work. */}
            <HomeMarketingBelowHero partnerLogos={PARTNER_LOGOS} partnerCopy={partnerCopy}>
                <DeferredHomeSections />
            </HomeMarketingBelowHero>
        </div>
    );
}
