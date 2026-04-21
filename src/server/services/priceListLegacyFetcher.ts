/**
 * Legacy /cennik data fetcher — the pre-Orchestrator baseline path.
 *
 * Used exclusively by the Phase 6 rollout flag when
 * `ORCHESTRATOR_ROLLOUT_PERCENT` routes a given request away from the
 * Performance Orchestrator. Produces the same `/cennik` page payload
 * shape the orchestrator returns, so the page component stays agnostic.
 *
 * What it deliberately does **not** do (this is the comparison baseline):
 *   - No tiered in-process cache (no `cacheFetch` per tier)
 *   - No per-tier timeouts / fail-soft wrappers
 *   - No TierStatus metadata in the payload
 *   - No orchestration summary logs
 *
 * What it does keep, for fairness:
 *   - Honours the same four HTTP endpoints (which are tier-cached at
 *     the CDN/edge layer via Phase 3 headers).
 *   - Falls back to empty arrays / null on fetch failure so the page
 *     never crashes, matching the orchestrator's contract.
 */

import { log } from '@/lib/logger';
import type {
    PriceCategory,
    PriceListMeta,
    PricingDoctor,
} from '@/services/api';
import type { ProcedureCategory } from '@/services/adminApi';

export interface LegacyCennikPayload {
    priceList: { data: PriceCategory[]; meta: PriceListMeta | null };
    pricingDoctors: PricingDoctor[];
    sectionBackgroundUrl: string | null;
    procedureCategories: ProcedureCategory[];
}

export interface LegacyCennikFetchParams {
    baseUrl: string;
    locale?: string;
    staffId?: string;
    search?: string;
    currency?: string;
    signal?: AbortSignal;
}

async function fetchJson<T>(
    url: string,
    fallback: T,
    label: string,
    signal?: AbortSignal
): Promise<T> {
    try {
        const response = await fetch(url, {
            next: { tags: ['price-list'] },
            signal,
        });
        if (!response.ok) {
            log.warn('Legacy /cennik fetch non-200', {
                label,
                status: response.status,
                url: response.url,
            });
            return fallback;
        }
        return (await response.json()) as T;
    } catch (error) {
        log.error('Legacy /cennik fetch failed', { label, error });
        return fallback;
    }
}

function buildPriceListUrl(params: LegacyCennikFetchParams): string {
    const queryParams = new URLSearchParams();
    if (params.locale && params.locale !== 'pl') {
        queryParams.set('lang', params.locale);
    }
    if (params.staffId) {
        queryParams.set('staffId', params.staffId);
    }
    if (params.search) {
        queryParams.set('search', params.search);
    }
    if (params.currency) {
        queryParams.set('currency', params.currency);
    }

    const query = queryParams.toString();
    return `${params.baseUrl}/api/procedures/price-list${query ? `?${query}` : ''}`;
}

export async function fetchCennikDataLegacy(
    params: LegacyCennikFetchParams
): Promise<LegacyCennikPayload> {
    const { baseUrl, signal } = params;

    const emptyPriceList = {
        data: [] as PriceCategory[],
        meta: null as PriceListMeta | null,
    };

    if (!baseUrl) {
        log.warn('Legacy /cennik fetch skipped: baseUrl not configured');
        return {
            priceList: emptyPriceList,
            pricingDoctors: [],
            sectionBackgroundUrl: null,
            procedureCategories: [],
        };
    }

    const [priceListPayload, doctorsPayload, backgroundPayload, categoriesPayload] =
        await Promise.all([
            fetchJson<{ data?: PriceCategory[]; meta?: PriceListMeta }>(
                buildPriceListUrl(params),
                {},
                'price-list',
                signal
            ),
            fetchJson<{ success?: boolean; data?: PricingDoctor[] }>(
                `${baseUrl}/api/procedures/doctors`,
                {},
                'doctors',
                signal
            ),
            fetchJson<{ success?: boolean; data?: { url?: string | null } | null }>(
                `${baseUrl}/api/section-backgrounds/price-list`,
                {},
                'section-background',
                signal
            ),
            fetchJson<{ success?: boolean; data?: ProcedureCategory[] }>(
                `${baseUrl}/api/procedure-categories?activeOnly=true`,
                {},
                'procedure-categories',
                signal
            ),
        ]);

    const sectionBackgroundUrl =
        backgroundPayload && typeof backgroundPayload === 'object'
            ? (backgroundPayload.data?.url ?? null)
            : null;

    return {
        priceList: {
            data: priceListPayload.data ?? [],
            meta: priceListPayload.meta ?? null,
        },
        pricingDoctors: doctorsPayload.data ?? [],
        sectionBackgroundUrl,
        procedureCategories: categoriesPayload.data ?? [],
    };
}
