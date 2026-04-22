import { log } from '@/lib/logger';

const CRUX_API_URL = 'https://chromeuxreport.googleapis.com/v1/records:queryRecord';

// ─── Public types ──────────────────────────────────────────────────────────

export type CruxRating = 'good' | 'needs_improvement' | 'poor';

export interface CruxMetricValue {
    p75: number;
    rating: CruxRating;
    histogram: { start: number; end?: number; density: number }[];
}

export interface CruxPageRecord {
    pageKey: string;
    url: string;
    lcp: CruxMetricValue | null;
    inp: CruxMetricValue | null;
    cls: CruxMetricValue | null;
    fcp: CruxMetricValue | null;
    formFactor: string;
    dataAvailable: boolean;
}

export interface CruxOriginRecord {
    origin: string;
    lcp: CruxMetricValue | null;
    inp: CruxMetricValue | null;
    cls: CruxMetricValue | null;
    fcp: CruxMetricValue | null;
    dataAvailable: boolean;
}

export interface CruxResult {
    origin: CruxOriginRecord | null;
    pages: CruxPageRecord[];
    fetchedAt: string;
}

// ─── Data cache (4 h) ─────────────────────────────────────────────────────

const CRUX_TTL = 4 * 60 * 60 * 1000;

interface CacheEntry {
    data: CruxResult;
    expiresAt: number;
}

const globalForCrux = globalThis as unknown as { _cruxCacheEntry?: CacheEntry };

function getCachedCrux(): CruxResult | null {
    const e = globalForCrux._cruxCacheEntry;
    if (!e || e.expiresAt <= Date.now()) return null;
    return e.data;
}

function cacheCrux(data: CruxResult): void {
    globalForCrux._cruxCacheEntry = { data, expiresAt: Date.now() + CRUX_TTL };
}

// ─── Config ────────────────────────────────────────────────────────────────

export function isCruxConfigured(): boolean {
    return Boolean(process.env.CRUX_API_KEY?.trim());
}

// ─── Template pages to query ───────────────────────────────────────────────

const TEMPLATE_PAGES: { pageKey: string; path: string }[] = [
    { pageKey: 'home', path: '/' },
    { pageKey: 'zabiegi', path: '/zabiegi' },
    { pageKey: 'cennik', path: '/cennik' },
    { pageKey: 'kontakt', path: '/kontakt' },
    { pageKey: 'aktualnosci', path: '/aktualnosci' },
    { pageKey: 'zespol', path: '/zespol' },
];

// ─── CrUX API internals ────────────────────────────────────────────────────

interface CruxHistogramBin {
    start: number;
    end?: number;
    density?: number;
}

interface CruxMetricData {
    histogram: CruxHistogramBin[];
    percentiles: { p75: number };
}

interface CruxApiMetrics {
    largest_contentful_paint?: CruxMetricData;
    interaction_to_next_paint?: CruxMetricData;
    cumulative_layout_shift?: CruxMetricData;
    first_contentful_paint?: CruxMetricData;
}

interface CruxApiResponse {
    record?: {
        key?: { url?: string; origin?: string; formFactor?: string };
        metrics?: CruxApiMetrics;
    };
}

function ratingLcp(p75: number): CruxRating {
    return p75 <= 2500 ? 'good' : p75 <= 4000 ? 'needs_improvement' : 'poor';
}

function ratingInp(p75: number): CruxRating {
    return p75 <= 200 ? 'good' : p75 <= 500 ? 'needs_improvement' : 'poor';
}

function ratingCls(p75: number): CruxRating {
    return p75 <= 0.1 ? 'good' : p75 <= 0.25 ? 'needs_improvement' : 'poor';
}

function ratingFcp(p75: number): CruxRating {
    return p75 <= 1800 ? 'good' : p75 <= 3000 ? 'needs_improvement' : 'poor';
}

function parseMetric(
    data: CruxMetricData | undefined,
    ratingFn: (p75: number) => CruxRating
): CruxMetricValue | null {
    if (!data?.percentiles) return null;
    return {
        p75: data.percentiles.p75,
        rating: ratingFn(data.percentiles.p75),
        histogram: data.histogram.map((b) => ({ start: b.start, end: b.end, density: b.density ?? 0 })),
    };
}

function extractMetrics(
    metrics: CruxApiMetrics | undefined
): Pick<CruxOriginRecord, 'lcp' | 'inp' | 'cls' | 'fcp'> {
    return {
        lcp: parseMetric(metrics?.largest_contentful_paint, ratingLcp),
        inp: parseMetric(metrics?.interaction_to_next_paint, ratingInp),
        cls: parseMetric(metrics?.cumulative_layout_shift, ratingCls),
        fcp: parseMetric(metrics?.first_contentful_paint, ratingFcp),
    };
}

async function fetchCruxRecord(
    payload: { url?: string; origin?: string; formFactor?: string },
    apiKey: string,
    requestId?: string
): Promise<CruxApiResponse | null> {
    const body = {
        ...payload,
        metrics: [
            'largest_contentful_paint',
            'interaction_to_next_paint',
            'cumulative_layout_shift',
            'first_contentful_paint',
        ],
    };

    const res = await fetch(`${CRUX_API_URL}?key=${encodeURIComponent(apiKey)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(15_000),
    });

    if (res.status === 404) return null; // insufficient real-user data

    if (!res.ok) {
        const errBody = await res.text().catch(() => '');
        log.warn('CrUX: record query failed', {
            route: 'server/integrations/crux/client',
            requestId,
            status: res.status,
            body: errBody.slice(0, 300),
        });
        return null;
    }

    return (await res.json()) as CruxApiResponse;
}

// ─── Public API ────────────────────────────────────────────────────────────

export async function queryCruxData(requestId?: string): Promise<CruxResult | null> {
    if (!isCruxConfigured()) return null;

    const cached = getCachedCrux();
    if (cached) return cached;

    const apiKey = process.env.CRUX_API_KEY!.trim();
    const siteOrigin = (() => {
        try { return new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'https://artmedicalcenter.pl').origin; }
        catch { return 'https://artmedicalcenter.pl'; }
    })();

    try {
        const settled = await Promise.allSettled([
            fetchCruxRecord({ origin: siteOrigin }, apiKey, requestId),
            ...TEMPLATE_PAGES.map((p) =>
                fetchCruxRecord({ url: `${siteOrigin}${p.path}`, formFactor: 'PHONE' }, apiKey, requestId)
            ),
        ]);

        const [originSettled, ...pageSettled] = settled;

        const origin: CruxOriginRecord = (() => {
            if (originSettled?.status === 'fulfilled' && originSettled.value?.record) {
                return { origin: siteOrigin, ...extractMetrics(originSettled.value.record.metrics), dataAvailable: true };
            }
            return { origin: siteOrigin, lcp: null, inp: null, cls: null, fcp: null, dataAvailable: false };
        })();

        const pages: CruxPageRecord[] = TEMPLATE_PAGES.map((tmpl, i) => {
            const settled = pageSettled[i];
            if (settled?.status === 'fulfilled' && settled.value?.record) {
                return {
                    pageKey: tmpl.pageKey,
                    url: `${siteOrigin}${tmpl.path}`,
                    ...extractMetrics(settled.value.record.metrics),
                    formFactor: 'PHONE',
                    dataAvailable: true,
                };
            }
            return {
                pageKey: tmpl.pageKey,
                url: `${siteOrigin}${tmpl.path}`,
                lcp: null,
                inp: null,
                cls: null,
                fcp: null,
                formFactor: 'PHONE',
                dataAvailable: false,
            };
        });

        const result: CruxResult = { origin, pages, fetchedAt: new Date().toISOString() };
        cacheCrux(result);
        return result;
    } catch (err) {
        log.warn('CrUX: queryCruxData threw', {
            route: 'server/integrations/crux/client',
            requestId,
            error: err instanceof Error ? err.message : String(err),
        });
        return null;
    }
}
