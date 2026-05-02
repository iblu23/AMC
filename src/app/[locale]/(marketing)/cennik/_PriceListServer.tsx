/**
 * Async server child for `/cennik` data orchestration.
 *
 * Why a child component?
 * - Moving the orchestrator/legacy data fetch off the route's top-level
 *   `default` function lets the surrounding `<Suspense fallback={...}>`
 *   actually mask the wait: the route can stream the document shell
 *   (JSON-LD, preload hints, skeleton) while this child resolves.
 * - Keeps the visible UX (skeleton geometry, glass background) identical;
 *   only the timing of the swap-in changes.
 *
 * The orchestration logic itself is unchanged — it still uses the rollout
 * gate, fail-soft fallback, and tier observability defined in
 * `priceListOrchestratorService` / `priceListLegacyFetcher`.
 */
import 'server-only';

import { headers } from 'next/headers';

import UnifiedPriceList from '@/components/UnifiedPriceList';
import { log } from '@/lib/logger';
import { recordRolloutDecision } from '@/server/observability/priceListObservability';
import { resolveCennikOrchestratorRollout } from '@/server/rollout/cennikOrchestratorRollout';
import { fetchCennikDataLegacy } from '@/server/services/priceListLegacyFetcher';
import {
    createPriceListOrchestratorService,
    type PriceListOrchestratorResult,
} from '@/server/services/priceListOrchestratorService';
import type { ProcedureCategory as DbProcedureCategory } from '@/services/adminApi';
import type { PriceCategory, PriceListMeta, PricingDoctor } from '@/services/api';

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

export type PriceListServerProps = {
    locale: string;
    baseUrl: string;
    searchParams: Record<string, string | string[] | undefined>;
};

export default async function PriceListServer({
    locale,
    baseUrl,
    searchParams,
}: PriceListServerProps) {
    const headerStore = await headers();

    const {
        priceList: initialPriceList,
        pricingDoctors: initialPricingDoctors,
        sectionBackgroundUrl: initialSectionBackgroundUrl,
        procedureCategories: initialProcedureCategories,
    } = await orchestratePriceListDataFetch(baseUrl, locale, searchParams, headerStore);

    return (
        <UnifiedPriceList
            initialPriceListData={initialPriceList.data}
            initialPriceListMeta={initialPriceList.meta}
            initialPricingDoctors={initialPricingDoctors}
            initialSectionBackgroundUrl={initialSectionBackgroundUrl}
            initialProcedureCategories={initialProcedureCategories}
        />
    );
}
