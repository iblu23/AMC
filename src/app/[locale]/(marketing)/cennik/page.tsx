/* eslint-disable react-refresh/only-export-components */
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { Suspense } from 'react';
import UnifiedPriceList from '@/components/UnifiedPriceList';
import PageIntroBackground from '@/components/PageIntroBackground';
import { buildLocalBusinessSchema } from '@/lib/medicalSchema';
import { generatePageMetadata } from '@/lib/generatePageMetadata';
import { serializeJsonLd } from '@/lib/jsonLd';
import {
    mergeHreflangOverrides,
    parseHreflangOverrides,
    parseJsonLdOverride,
    PRICE_LIST_CANONICAL_PATH,
    type PriceListSeoConfig,
    type PriceListSeoLocaleOverride,
} from '@/lib/priceListSeoConfig';
import { loadPriceListSeoConfig } from '@/lib/priceListSeoConfig.server';
import PerceivedRouteMark from '@/components/performance/PerceivedRouteMark';
import { PriceListSkeletonShell } from '@/components/pricing/PriceListSkeletonShell';
import { LandingPreloadHints } from '@/components/performance/LandingPreloadHints';
import { IntentPrefetchManager } from '@/components/performance/IntentPrefetchManager';
import { QueryProviders } from '@/app/providers/QueryProviders';
import { PriceListWebVitalsDebugPortalClient } from './PriceListWebVitalsDebugPortalClient';
import {
    createPriceListOrchestratorService,
    type PriceListOrchestratorResult,
} from '@/server/services/priceListOrchestratorService';
import { fetchCennikDataLegacy } from '@/server/services/priceListLegacyFetcher';
import { resolveCennikOrchestratorRollout } from '@/server/rollout/cennikOrchestratorRollout';
import { recordRolloutDecision } from '@/server/observability/priceListObservability';
import { log } from '@/lib/logger';
import type { PriceCategory, PriceListMeta, PricingDoctor } from '@/services/api';
import type { ProcedureCategory as DbProcedureCategory } from '@/services/adminApi';
import { PriceListWebVitalsClient } from '@/components/performance/PriceListWebVitalsClient';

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

function parseKeywordOverride(keywords: string): string[] | null {
    const trimmed = keywords.trim();
    if (!trimmed) return null;
    const parts = trimmed
        .split(',')
        .map((value) => value.trim())
        .filter(Boolean);
    return parts.length > 0 ? parts : null;
}

function applyMetaOverrides(
    base: { title: string; description: string; keywords: string[] },
    override: PriceListSeoLocaleOverride | undefined
): { title: string; description: string; keywords: string[] } {
    if (!override) return base;
    const keywordsOverride = parseKeywordOverride(override.keywords);
    return {
        title: override.title.trim() || base.title,
        description: override.description.trim() || base.description,
        keywords: keywordsOverride ?? base.keywords,
    };
}

function applyHreflangOverridesToMetadata(
    metadata: Metadata,
    adminConfig: PriceListSeoConfig
): Metadata {
    const overrides = parseHreflangOverrides(adminConfig.hreflangOverrides);
    if (!overrides || !metadata.alternates?.languages) return metadata;

    const currentLanguages = metadata.alternates.languages as Record<string, string | URL>;
    const normalized: Record<string, string> = {};
    for (const [key, value] of Object.entries(currentLanguages)) {
        if (typeof value === 'string') normalized[key] = value;
        else if (value instanceof URL) normalized[key] = value.toString();
    }

    const merged = mergeHreflangOverrides(normalized, overrides);

    return {
        ...metadata,
        alternates: {
            ...metadata.alternates,
            languages: merged,
        },
    };
}

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    const baseMeta = PRICE_LIST_METADATA[locale] ?? PRICE_LIST_METADATA.en;

    const adminConfig = await loadPriceListSeoConfig();
    const effective = applyMetaOverrides(baseMeta, adminConfig.perLocale[locale]);

    const baseMetadata = generatePageMetadata({
        title: effective.title,
        description: effective.description,
        canonical: PRICE_LIST_CANONICAL_PATH,
        keywords: effective.keywords,
        locale,
    });

    return applyHreflangOverridesToMetadata(baseMetadata, adminConfig);
}

const defaultSchema = buildLocalBusinessSchema();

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
 * PERFORMANCE ORCHESTRATOR — /cennik data fetch (Phase 6)
 *
 * Two code paths coexist during the phased rollout:
 *
 *  1. `orchestrator` — the new Performance Orchestrator Service with
 *     tiered caching (TIER 1/2/3), per-tier timeouts, fail-soft
 *     isolation, and structured `metric=cennik.*` observability.
 *  2. `legacy` — the pre-orchestrator baseline path which issues direct
 *     per-endpoint fetches against `/api/procedures/price-list`,
 *     `/api/procedures/doctors`, `/api/section-backgrounds/price-list`
 *     and `/api/procedure-categories?activeOnly=true`.
 *
 * The rollout flag (`ORCHESTRATOR_ROLLOUT_PERCENT`) deterministically
 * buckets each visitor into one path or the other. The decision is
 * emitted as `metric=cennik.rollout` so dashboards can slice every
 * downstream Core Web Vital or tier metric by code-path during the
 * canary window.
 */
type CennikPayload = {
    priceList: { data: PriceCategory[]; meta: PriceListMeta | null };
    pricingDoctors: PricingDoctor[];
    sectionBackgroundUrl: string | null;
    procedureCategories: DbProcedureCategory[];
};

type CennikPayloadWithDiagnostics = CennikPayload & {
    tiers?: PriceListOrchestratorResult['tiers'];
};

const EMPTY_CENNIK_PAYLOAD: CennikPayload = {
    priceList: { data: [], meta: null },
    pricingDoctors: [],
    sectionBackgroundUrl: null,
    procedureCategories: [],
};

function pickFirstSearchParam(value: string | string[] | undefined): string | undefined {
    if (Array.isArray(value)) return value[0];
    return value ?? undefined;
}

function pickFirstPresentSearchParam(
    searchParams: Record<string, string | string[] | undefined> | undefined,
    ...keys: string[]
): string | undefined {
    for (const key of keys) {
        const value = pickFirstSearchParam(searchParams?.[key]);
        if (value != null && value.length > 0) {
            return value;
        }
    }

    return undefined;
}

async function runOrchestratorPath(
    baseUrl: string,
    locale: string,
    searchParams?: Record<string, string | string[] | undefined>
): Promise<CennikPayloadWithDiagnostics> {
    const staffId = pickFirstSearchParam(searchParams?.staffId);
    const search = pickFirstPresentSearchParam(searchParams, 'q', 'search');
    const currency = pickFirstSearchParam(searchParams?.currency);

    const orchestrator = createPriceListOrchestratorService(baseUrl);
    const result = await orchestrator.orchestratePriceListFetch({
        baseUrl,
        locale,
        staffId,
        search,
        currency,
    });

    log.info('Price list data orchestration completed', {
        codePath: 'orchestrator',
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
        tiers: result.tiers,
    };
}

async function runLegacyPath(
    baseUrl: string,
    locale: string,
    searchParams?: Record<string, string | string[] | undefined>
): Promise<CennikPayload> {
    const staffId = pickFirstSearchParam(searchParams?.staffId);
    const search = pickFirstPresentSearchParam(searchParams, 'q', 'search');
    const currency = pickFirstSearchParam(searchParams?.currency);

    const payload = await fetchCennikDataLegacy({
        baseUrl,
        locale,
        staffId,
        search,
        currency,
    });

    log.info('Price list data legacy fetch completed', {
        codePath: 'legacy',
        locale,
        priceListItems: payload.priceList.data.length,
        doctorCount: payload.pricingDoctors.length,
        categoryCount: payload.procedureCategories.length,
    });

    return payload;
}

function hasLikelyDataFetchFailure(payload: CennikPayload): boolean {
    return (
        payload.priceList.data.length === 0 &&
        payload.pricingDoctors.length === 0 &&
        payload.procedureCategories.length === 0
    );
}

async function orchestratePriceListDataFetch(
    baseUrl: string,
    locale: string,
    searchParams: Record<string, string | string[] | undefined> | undefined,
    headerStore: Awaited<ReturnType<typeof headers>>
): Promise<CennikPayload & { codePath: 'orchestrator' | 'legacy' }> {
    const visitorId =
        headerStore.get('x-forwarded-for') ??
        headerStore.get('x-real-ip') ??
        headerStore.get('x-session-id') ??
        headerStore.get('x-request-id') ??
        null;

    const outcome = resolveCennikOrchestratorRollout({
        bucketKey: visitorId ?? undefined,
        searchParams,
        headers: headerStore,
        locale,
    });

    recordRolloutDecision({
        codePath: outcome.decision,
        percent: outcome.percent,
        source: outcome.source,
        locale,
        bucket: outcome.bucket,
        bucketHash: outcome.bucketHash,
        requestId: headerStore.get('x-request-id') ?? undefined,
    });

    try {
        if (outcome.decision === 'orchestrator') {
            const payload = await runOrchestratorPath(baseUrl, locale, searchParams);
            const priceListTierStatus = payload.tiers?.priceList.status;
            const shouldTryLegacyFallback =
                priceListTierStatus === 'timeout' ||
                priceListTierStatus === 'error' ||
                hasLikelyDataFetchFailure(payload);

            if (shouldTryLegacyFallback) {
                log.warn('Price list orchestrator degraded; attempting legacy fallback', {
                    locale,
                    codePath: outcome.decision,
                    priceListTierStatus,
                    priceListItems: payload.priceList.data.length,
                    doctorCount: payload.pricingDoctors.length,
                    categoryCount: payload.procedureCategories.length,
                });

                const legacyFallbackPayload = await runLegacyPath(baseUrl, locale, searchParams);
                if (!hasLikelyDataFetchFailure(legacyFallbackPayload)) {
                    return { ...legacyFallbackPayload, codePath: 'legacy' };
                }
            }

            return { ...payload, codePath: 'orchestrator' };
        }

        const payload = await runLegacyPath(baseUrl, locale, searchParams);

        if (hasLikelyDataFetchFailure(payload)) {
            log.warn('Price list legacy path empty; attempting orchestrator fallback', {
                locale,
                codePath: outcome.decision,
            });

            const orchestratorFallbackPayload = await runOrchestratorPath(
                baseUrl,
                locale,
                searchParams
            );
            if (!hasLikelyDataFetchFailure(orchestratorFallbackPayload)) {
                return { ...orchestratorFallbackPayload, codePath: 'orchestrator' };
            }
        }

        return { ...payload, codePath: 'legacy' };
    } catch (error) {
        log.error('Price list data fetch failed on selected code path', {
            codePath: outcome.decision,
            error,
            locale,
        });
        return { ...EMPTY_CENNIK_PAYLOAD, codePath: outcome.decision };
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

    const adminSeoConfig = await loadPriceListSeoConfig();
    const adminJsonLd = parseJsonLdOverride(adminSeoConfig.jsonLd);
    const schemaPayload = adminJsonLd ?? defaultSchema;

    // Phase 6: rollout flag selects orchestrator vs. legacy code path.
    // Both paths produce the same payload shape so the page component
    // stays agnostic; the chosen code path is emitted as telemetry and
    // logged on the assembled payload for dashboard slicing.
    const {
        priceList: initialPriceList,
        pricingDoctors: initialPricingDoctors,
        sectionBackgroundUrl: initialSectionBackgroundUrl,
        procedureCategories: initialProcedureCategories,
    } = await orchestratePriceListDataFetch(baseUrl, locale, resolvedSearchParams, headerStore);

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
                dangerouslySetInnerHTML={{ __html: serializeJsonLd(schemaPayload) }}
            />
            <LandingPreloadHints nonce={cspNonce} />
            <IntentPrefetchManager />
            <PageIntroBackground />
            <QueryProviders>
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
                    <UnifiedPriceList
                        initialPriceListData={initialPriceList.data}
                        initialPriceListMeta={initialPriceList.meta}
                        initialPricingDoctors={initialPricingDoctors}
                        initialSectionBackgroundUrl={initialSectionBackgroundUrl}
                        initialProcedureCategories={initialProcedureCategories}
                    />
                </Suspense>
            </QueryProviders>

            {/* Web Vitals monitoring */}
            <Suspense fallback={null}>
                <PriceListWebVitalsClient />
            </Suspense>

            <PriceListWebVitalsDebugPortalClient enabled={showVitalsDebug} />
        </div>
    );
}
