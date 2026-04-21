/* eslint-disable react-refresh/only-export-components */
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { Suspense } from 'react';
import UnifiedPriceListServerWrapper from '@/components/UnifiedPriceListServerWrapper';
import PageIntroBackground from '@/components/PageIntroBackground';
import { buildLocalBusinessSchema } from '@/lib/medicalSchema';
import { generatePageMetadata } from '@/lib/generatePageMetadata';
import { serializeJsonLd } from '@/lib/jsonLd';
import PerceivedRouteMark from '@/components/performance/PerceivedRouteMark';
import { PriceListSkeletonShell } from '@/components/pricing/PriceListSkeletonShell';
import { PriceListWebVitals } from '@/components/performance/PriceListWebVitals';
import { LandingPreloadHints } from '@/components/performance/LandingPreloadHints';
import { IntentPrefetchManager } from '@/components/performance/IntentPrefetchManager';
import { PriceListWebVitalsDebugPortalClient } from './PriceListWebVitalsDebugPortalClient';
import type { PriceCategory, PriceListMeta, PricingDoctor } from '@/services/api';
import type { ProcedureCategory as DbProcedureCategory } from '@/services/adminApi';

const PRICE_LIST_METADATA: Record<
    string,
    {
        title: string;
        description: string;
        keywords: string[];
    }
> = {
    pl: {
        title: 'Cennik zabiegów chirurgii plastycznej i medycyny estetycznej',
        description:
            'Przejrzysty cennik zabiegów chirurgii plastycznej i medycyny estetycznej w Art Medical Center AMC. Sprawdź ceny konsultacji i procedur bez zmiany backendowych wartości cenowych.',
        keywords: [
            'cennik chirurgia plastyczna',
            'ceny zabiegów medycyna estetyczna',
            'cennik AMC Szczecin',
            'cennik konsultacji chirurg plastyczny',
            'art medical center cennik',
        ],
    },
    en: {
        title: 'Price List for Plastic Surgery and Aesthetic Procedures',
        description:
            'Transparent pricing for plastic surgery and aesthetic medicine procedures at Art Medical Center AMC. Review consultation and treatment information while backend-managed price values remain unchanged.',
        keywords: [
            'plastic surgery prices',
            'aesthetic procedure price list',
            'rhinoplasty cost',
            'breast augmentation price',
            'Art Medical Center price list',
        ],
    },
    de: {
        title: 'Preisliste für plastische Chirurgie und ästhetische Behandlungen',
        description:
            'Transparente Preisliste für plastische Chirurgie und ästhetische Medizin im Art Medical Center AMC. Lesen Sie Beratungs- und Behandlungsinformationen, während backendverwaltete Preiswerte unverändert bleiben.',
        keywords: [
            'preisliste plastische chirurgie',
            'preise ästhetische behandlungen',
            'nasenkorrektur kosten',
            'brustvergrößerung preis',
            'Art Medical Center preisliste',
        ],
    },
};

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    const metadata = PRICE_LIST_METADATA[locale] ?? PRICE_LIST_METADATA.en;

    return generatePageMetadata({
        title: metadata.title,
        description: metadata.description,
        canonical: '/cennik',
        keywords: metadata.keywords,
        locale,
    });
}

const schema = buildLocalBusinessSchema();

function resolveBaseUrl(headerStore: Awaited<ReturnType<typeof headers>>) {
    const protocol = headerStore.get('x-forwarded-proto') ?? 'https';
    const host = headerStore.get('x-forwarded-host') ?? headerStore.get('host');
    if (!host) return process.env.NEXT_PUBLIC_SITE_URL ?? 'https://artmedicalcenter.com';
    return `${protocol}://${host}`;
}

async function fetchInitialPriceListData(baseUrl: string, locale: string) {
    try {
        const query = locale === 'pl' ? '' : `?lang=${encodeURIComponent(locale)}`;
        const response = await fetch(`${baseUrl}/api/procedures/price-list${query}`, {
            next: { tags: ['price-list'] },
        });
        if (!response.ok) {
            return { data: [] as PriceCategory[], meta: null as PriceListMeta | null };
        }
        const payload = (await response.json()) as {
            data?: PriceCategory[];
            meta?: PriceListMeta;
        };
        return {
            data: payload.data ?? [],
            meta: payload.meta ?? null,
        };
    } catch {
        return {
            data: [] as PriceCategory[],
            meta: null as PriceListMeta | null,
        };
    }
}

async function fetchInitialPricingDoctors(baseUrl: string) {
    try {
        const response = await fetch(`${baseUrl}/api/procedures/doctors`, {
            next: { tags: ['pricing-doctors'], revalidate: 3600 },
        });
        if (!response.ok) {
            return [] as PricingDoctor[];
        }
        const payload = (await response.json()) as { data?: PricingDoctor[] };
        return payload.data ?? [];
    } catch {
        return [] as PricingDoctor[];
    }
}

async function fetchInitialSectionBackgroundUrl(baseUrl: string, pageKey: string) {
    try {
        const response = await fetch(
            `${baseUrl}/api/section-backgrounds/${encodeURIComponent(pageKey)}`,
            {
                next: { tags: ['section-backgrounds'], revalidate: 3600 },
            }
        );
        if (!response.ok) return null;
        const payload = (await response.json()) as { data?: { url?: string | null } | null };
        return payload.data?.url ?? null;
    } catch {
        return null;
    }
}

async function fetchInitialProcedureCategories(baseUrl: string) {
    try {
        const response = await fetch(`${baseUrl}/api/procedure-categories?activeOnly=true`, {
            next: { tags: ['procedure-categories'], revalidate: 3600 },
        });
        if (!response.ok) return [] as DbProcedureCategory[];
        const payload = (await response.json()) as { data?: DbProcedureCategory[] };
        return payload.data ?? [];
    } catch {
        return [] as DbProcedureCategory[];
    }
}

export default async function PriceListPage({
    params,
    searchParams,
}: {
    params: Promise<{ locale: string }>;
    searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
    const headerStore = await headers();
    const cspNonce = headerStore.get('x-csp-nonce') ?? undefined;
    const { locale } = await params;
    const resolvedSearchParams = (await searchParams) ?? {};
    const baseUrl = resolveBaseUrl(headerStore);
    const [
        initialPriceList,
        initialPricingDoctors,
        initialSectionBackgroundUrl,
        initialProcedureCategories,
    ] = await Promise.all([
        fetchInitialPriceListData(baseUrl, locale),
        fetchInitialPricingDoctors(baseUrl),
        fetchInitialSectionBackgroundUrl(baseUrl, 'price-list'),
        fetchInitialProcedureCategories(baseUrl),
    ]);
    const showVitalsDebug = Object.prototype.hasOwnProperty.call(
        resolvedSearchParams,
        'vitals-debug'
    );

    return (
        <div className="pt-32 pb-24 bg-transparent min-h-screen relative overflow-x-hidden">
            <script
                nonce={cspNonce}
                suppressHydrationWarning
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }}
            />
            <LandingPreloadHints nonce={cspNonce} />
            <IntentPrefetchManager />
            <PageIntroBackground />
            <Suspense
                fallback={
                    <section
                        className="max-w-[1600px] mx-auto px-4 sm:px-12 lg:px-20 xl:px-32 py-12"
                        aria-busy="true"
                        aria-live="polite"
                    >
                        <PerceivedRouteMark routeId="price-list" event="start" />
                        <PriceListSkeletonShell />
                        <PerceivedRouteMark routeId="price-list" event="first-skeleton" />
                    </section>
                }
            >
                <UnifiedPriceListServerWrapper
                    initialPriceListData={initialPriceList.data}
                    initialPriceListMeta={initialPriceList.meta}
                    initialPricingDoctors={initialPricingDoctors}
                    initialSectionBackgroundUrl={initialSectionBackgroundUrl}
                    initialProcedureCategories={initialProcedureCategories}
                />
            </Suspense>

            {/* Web Vitals monitoring */}
            <Suspense fallback={null}>
                <PriceListWebVitals />
            </Suspense>

            <PriceListWebVitalsDebugPortalClient enabled={showVitalsDebug} />
        </div>
    );
}
