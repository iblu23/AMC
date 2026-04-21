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
import { createPriceListOrchestratorService } from '@/server/services/priceListOrchestratorService';
import { log } from '@/lib/logger';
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

/**
 * Resolve base URL for API calls
 * Respects X-Forwarded-* headers for reverse proxy environments
 */
function resolveBaseUrl(headerStore: Awaited<ReturnType<typeof headers>>) {
    const protocol = headerStore.get('x-forwarded-proto') ?? 'https';
    const host = headerStore.get('x-forwarded-host') ?? headerStore.get('host');
    if (!host) return process.env.NEXT_PUBLIC_SITE_URL ?? 'https://artmedicalcenter.com';
    return `${protocol}://${host}`;
}

/**
 * PERFORMANCE ORCHESTRATOR INTEGRATION
 *
 * Delegates all data fetching to the Performance Orchestrator Service.
 * This ensures:
 * 1. Single source of truth for all price-list data
 * 2. Tiered caching based on data volatility
 * 3. No redundant API requests
 * 4. Clean separation of concerns (business logic vs UI)
 *
 * Caching Strategy:
 * - TIER 1 (Static): Procedure categories (force-cache, 24h server + 1h ISR)
 * - TIER 2 (Semi-Static): Doctors, backgrounds (ISR, 1h server + 30min ISR)
 * - TIER 3 (Real-Time): Price list (no-store, 60s server for coalescing only)
 */
async function orchestratePriceListDataFetch(
    baseUrl: string,
    locale: string,
    searchParams?: Record<string, string | string[] | undefined>
): Promise<{
    priceList: { data: PriceCategory[]; meta: PriceListMeta | null };
    pricingDoctors: PricingDoctor[];
    sectionBackgroundUrl: string | null;
    procedureCategories: DbProcedureCategory[];
}> {
    try {
        // Extract query parameters from search params
        const staffId = Array.isArray(searchParams?.staffId)
            ? searchParams.staffId[0]
            : searchParams?.staffId;
        const search = Array.isArray(searchParams?.search)
            ? searchParams.search[0]
            : searchParams?.search;
        const currency = Array.isArray(searchParams?.currency)
            ? searchParams.currency[0]
            : searchParams?.currency;

        // Initialize Performance Orchestrator Service
        const orchestrator = createPriceListOrchestratorService(baseUrl);

        // Orchestrate all fetches (with tiered caching)
        const result = await orchestrator.orchestratePriceListFetch({
            baseUrl,
            locale,
            staffId,
            search,
            currency,
        });

        log.info('Price list data orchestration completed', {
            locale,
            priceListItems: result.priceList.data.length,
            doctorCount: result.pricingDoctors.length,
            categoryCount: result.procedureCategories.length,
            cacheStrategy: result.cacheStrategy,
        });

        return {
            priceList: result.priceList,
            pricingDoctors: result.pricingDoctors,
            sectionBackgroundUrl: result.sectionBackgroundUrl,
            procedureCategories: result.procedureCategories,
        };
    } catch (error) {
        log.error('Price list orchestration failed', {
            error,
            locale,
        });

        // Return empty fallback to prevent page crash
        return {
            priceList: { data: [], meta: null },
            pricingDoctors: [],
            sectionBackgroundUrl: null,
            procedureCategories: [],
        };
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

    // Use Performance Orchestrator to fetch all price-list data
    // This provides tiered caching and a single source of truth
    const {
        priceList: initialPriceList,
        pricingDoctors: initialPricingDoctors,
        sectionBackgroundUrl: initialSectionBackgroundUrl,
        procedureCategories: initialProcedureCategories,
    } = await orchestratePriceListDataFetch(baseUrl, locale, resolvedSearchParams);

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
