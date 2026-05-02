/* eslint-disable react-refresh/only-export-components */
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { Suspense } from 'react';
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
import { QueryProviders } from '@/app/providers/QueryProviders';
import { PriceListWebVitalsDebugPortalClient } from './PriceListWebVitalsDebugPortalClient';
import { PriceListWebVitalsClient } from '@/components/performance/PriceListWebVitalsClient';
import PriceListServer from './_PriceListServer';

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
 * PERFORMANCE — /cennik streaming shell
 *
 * The price-list orchestration (orchestrator-vs-legacy rollout, tier
 * fan-out, and fail-soft fallback) lives in `./_PriceListServer.tsx`,
 * an async Server Component wrapped by the `<Suspense>` boundary below.
 * That lets the document stream the JSON-LD, preload hints, and
 * `PriceListSkeletonShell` straight away while the data fetch resolves
 * inside the suspended subtree — so the skeleton actually shows on cold
 * navigation instead of waiting for the orchestrator first.
 *
 * The page itself only awaits `loadPriceListSeoConfig` (cached via
 * `unstable_cache`) for JSON-LD, so this top-level handler stays cheap
 * and the heavy server work runs in parallel with HTML streaming.
 */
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
            {/*
              `IntentPrefetchManager` is mounted once by the marketing layout
              (`(marketing)/layout.tsx`); duplicating it here would double the
              pointer/touch listeners and inline script work, so it's omitted.
            */}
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
                    <PriceListServer
                        locale={locale}
                        baseUrl={baseUrl}
                        searchParams={resolvedSearchParams}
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
