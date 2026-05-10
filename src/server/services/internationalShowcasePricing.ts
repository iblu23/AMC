import { NextRequest } from 'next/server';
import { log } from '@/lib/logger';
import { listProcedurePriceList } from '@/server/controllers/procedures';
import { PROCEDURES, type CountryCode } from '@/components/international/internationalData';
import type { InternationalShowcasePricingRow } from '@/components/international/internationalPricingShowcase.types';
import type { DisplayCurrency } from '@/lib/currency';

/**
 * Slug / name hints to match live price-catalog rows (PL + EN variants).
 * Order must follow `PROCEDURES` in internationalData.ts.
 */
const MATCHERS: Array<{
    slugCandidates: string[];
    namePatterns: RegExp[];
}> = [
    {
        slugCandidates: [
            'rhinoplasty',
            'plastyka-nosa',
            'korekta-nosa',
            'nose-job',
            'septoplasty',
        ],
        namePatterns: [
            /rhinoplasty/i,
            /nose\s*surgery/i,
            /nasal/i,
            /plastyka\s*nosa/i,
            /korekta\s*nosa/i,
        ],
    },
    {
        slugCandidates: [
            'breast-augmentation',
            'powiekszenie-piersi',
            'powiększenie-piersi',
            'augmentation-mammoplasty',
            'breast-implants',
        ],
        namePatterns: [
            /breast\s*augmentation/i,
            /augmentation\s*mammoplasty/i,
            /breast\s*enlargement/i,
            /powi[eę]kszenie\s*piersi/i,
        ],
    },
    {
        slugCandidates: [
            'abdominoplasty',
            'tummy-tuck',
            'plastyka-brzucha',
            'abdominal-plasty',
        ],
        namePatterns: [
            /abdominoplasty/i,
            /tummy\s*tuck/i,
            /plastyka\s*brzucha/i,
        ],
    },
    {
        slugCandidates: ['facelift', 'lifting-twarzy', 'face-lift', 'rhytidectomy'],
        namePatterns: [/facelift/i, /lifting\s*twarzy/i, /rhytidectomy/i],
    },
    {
        slugCandidates: [
            'blepharoplasty',
            'blefaroplastyka',
            'plastyka-powiek',
            'eyelid',
        ],
        namePatterns: [/blepharoplasty/i, /eyelid/i, /powiek/i, /blefaroplast/i],
    },
    {
        slugCandidates: [
            'liposuction',
            'liposukcja',
            'lipoplasty',
            'odsysanie-tluszczu',
            'odsysanie-tłuszczu',
        ],
        namePatterns: [/liposuction/i, /liposukcj/i, /body\s*contouring.*lipo/i],
    },
];

type PriceListItemShape = {
    slug: string | null;
    name: string;
    priceRangeMin: number | null;
    priceRangeMax: number | null;
    convertedPrice?: number | null;
    exactPrice?: number | null;
    availablePrices?: Array<{
        priceRangeMin?: number;
        priceRangeMax?: number;
        pricePln: number;
    }>;
};

type PriceCategoryShape = { items: PriceListItemShape[] };

function normalizeToken(s: string | null | undefined): string {
    return (s ?? '').toLowerCase().trim();
}

function findCatalogItem(
    items: PriceListItemShape[],
    matcher: (typeof MATCHERS)[number]
): PriceListItemShape | null {
    for (const item of items) {
        const slug = normalizeToken(item.slug);
        for (const c of matcher.slugCandidates) {
            if (!slug) continue;
            if (slug === c || slug.includes(c)) {
                return item;
            }
        }
    }
    for (const item of items) {
        const name = normalizeToken(item.name);
        if (matcher.namePatterns.some((re) => re.test(name))) {
            return item;
        }
    }
    return null;
}

function rangeFromItem(item: PriceListItemShape): [number, number] | null {
    const { priceRangeMin: rmin, priceRangeMax: rmax } = item;
    if (
        rmin != null &&
        rmax != null &&
        Number.isFinite(rmin) &&
        Number.isFinite(rmax) &&
        rmax >= rmin
    ) {
        return [rmin, rmax];
    }
    const exact = item.exactPrice;
    if (exact != null && Number.isFinite(exact)) {
        return [exact, exact];
    }
    const conv = item.convertedPrice;
    if (conv != null && Number.isFinite(conv)) {
        return [conv, conv];
    }
    const apRange = item.availablePrices?.find(
        (p) =>
            p.priceRangeMin != null &&
            p.priceRangeMax != null &&
            Number.isFinite(p.priceRangeMin) &&
            Number.isFinite(p.priceRangeMax) &&
            p.priceRangeMax >= p.priceRangeMin
    );
    if (apRange?.priceRangeMin != null && apRange.priceRangeMax != null) {
        return [apRange.priceRangeMin, apRange.priceRangeMax];
    }
    return null;
}

function roundRange(lo: number, hi: number): [number, number] {
    const a = Math.round(lo);
    const b = Math.round(hi);
    return a <= b ? [a, b] : [b, a];
}

function resolveRequestBaseUrl(): string {
    const explicit =
        process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
        process.env.SITE_URL?.trim() ||
        process.env.APP_URL?.trim();
    if (explicit) {
        return explicit.replace(/\/$/, '');
    }
    if (process.env.VERCEL_URL) {
        return `https://${process.env.VERCEL_URL.replace(/\/$/, '')}`;
    }
    return 'http://127.0.0.1:3000';
}

/**
 * Loads indicative procedure ranges for international satellite pages using the same
 * price-list pipeline as `/cennik` (catalog + doctor-from pricing + NBP conversion).
 * Returns `null` when the controller errors so callers can fall back to static copy.
 */
export async function fetchInternationalShowcasePricing(
    country: CountryCode
): Promise<InternationalShowcasePricingRow[] | null> {
    const resolvedCurrency: DisplayCurrency =
        country === 'de' ? 'EUR' : country === 'gb' ? 'GBP' : 'USD';

    const base = resolveRequestBaseUrl();
    const params = new URLSearchParams();
    params.set('lang', 'en');
    params.set('currency', resolvedCurrency);

    try {
        const request = new NextRequest(`${base}/api/procedures/price-list?${params.toString()}`);
        const response = await listProcedurePriceList(request);
        if (!response.ok) {
            log.warn('internationalShowcasePricing: price-list HTTP error', {
                country,
                status: response.status,
            });
            return null;
        }
        const payload = (await response.json()) as {
            success?: boolean;
            data?: PriceCategoryShape[];
        };
        if (payload.success === false || !Array.isArray(payload.data)) {
            log.warn('internationalShowcasePricing: invalid price-list payload', { country });
            return null;
        }

        const flat: PriceListItemShape[] = payload.data.flatMap((c) => c.items ?? []);
        if (flat.length === 0) {
            log.warn('internationalShowcasePricing: empty price-list', { country });
            return null;
        }

        const rows: InternationalShowcasePricingRow[] = [];

        for (let i = 0; i < PROCEDURES.length; i++) {
            const proc = PROCEDURES[i];
            const matcher = MATCHERS[i];
            if (!matcher) {
                return null;
            }

            const item = findCatalogItem(flat, matcher);
            const raw = item ? rangeFromItem(item) : null;
            if (raw == null) {
                log.warn('internationalShowcasePricing: missing catalog row or convertible range', {
                    country,
                    procedureIndex: i,
                    hadItem: item != null,
                });
                return null;
            }

            const [lo, hi] = roundRange(raw[0], raw[1]);
            rows.push({
                nameEn: proc.nameEn,
                displayMin: lo,
                displayMax: hi,
                recoveryDays: proc.recoveryDays,
                stayRecommendedDays: proc.stayRecommendedDays,
            });
        }

        return rows;
    } catch (error) {
        log.warn('internationalShowcasePricing: fetch failed', { country, error });
        return null;
    }
}
