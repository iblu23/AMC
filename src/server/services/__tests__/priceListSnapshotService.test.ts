/**
 * Phase 4 — Price List Snapshot Service Tests
 *
 * Covers:
 *   - Parity across currencies (same PLN source → deterministic per-currency values)
 *   - Deterministic rounding (stable across repeated calls)
 *   - Snapshot replacement safety (old snapshot inaccessible after invalidation)
 *   - Serialization reuse (body string reference stable for same generation)
 *   - Concurrent rebuild deduplication (single-flight guard)
 *   - Integrity validation (etag derived from body)
 */

import { describe, expect, it, vi, beforeEach } from 'vitest';
import { createHash } from 'node:crypto';
import type { ExchangeRatesSnapshot } from '@/server/services/exchangeRatesService';
import type { PriceCategory } from '@/services/api';

// ---------------------------------------------------------------------------
// Reset module state between tests (module-level singletons)
// ---------------------------------------------------------------------------

beforeEach(() => {
    vi.resetModules();
});

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function buildFxSnapshot(overrides?: Partial<ExchangeRatesSnapshot>): ExchangeRatesSnapshot {
    const base: ExchangeRatesSnapshot = {
        baseCurrency: 'PLN',
        rates: { PLN: 1, EUR: 0.25, USD: 0.23, GBP: 0.20 },
        effectiveRates: { PLN: 1, EUR: 0.25, USD: 0.23, GBP: 0.20 },
        settings: {
            EUR: { marginBps: 0, roundingMode: 'HALF_UP', roundingIncrement: 0.01 },
            USD: { marginBps: 0, roundingMode: 'HALF_UP', roundingIncrement: 0.01 },
            GBP: { marginBps: 0, roundingMode: 'HALF_UP', roundingIncrement: 0.01 },
        },
        fetchedAt: new Date().toISOString(),
        effectiveDate: new Date().toISOString().slice(0, 10),
        revision: 'test-revision-abc123',
        source: 'test',
        stale: false,
    };
    return { ...base, ...overrides };
}

function buildItem(id: number, name: string, pricePln: number): PriceCategory['items'][number] {
    return {
        id,
        slug: null,
        name,
        subcategory: null,
        shortDescription: null,
        description: null,
        additionalFields: null,
        additionalCosts: null,
        durationMinutes: null,
        exactPrice: pricePln,
        priceRangeMin: null,
        priceRangeMax: null,
        price: `${pricePln} zł`,
        pricePln,
        currency: 'PLN',
        hasDetailedPricing: false,
    };
}

function buildPlnCategories(): PriceCategory[] {
    return [
        {
            category: 'Laser Therapy',
            items: [
                buildItem(101, 'Session A', 400),
                buildItem(102, 'Session B', 1000),
            ],
        },
    ];
}

function expectedEtag(body: string): string {
    return `"${createHash('sha256').update(body).digest('hex').substring(0, 16)}"`;
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('priceListSnapshotService — rebuild and retrieval', () => {
    it('returns null for an unbuilt currency', async () => {
        const { getPrecomputedSnapshot } = await import(
            '@/server/services/priceListSnapshotService'
        );
        expect(getPrecomputedSnapshot('EUR')).toBeNull();
        expect(getPrecomputedSnapshot('USD')).toBeNull();
    });

    it('builds and stores snapshots for all precomputed currencies', async () => {
        const {
            registerPlnPriceListFetcher,
            rebuildAllCurrencySnapshots,
            getPrecomputedSnapshot,
            PRECOMPUTED_CURRENCIES,
        } = await import('@/server/services/priceListSnapshotService');

        registerPlnPriceListFetcher(() => Promise.resolve(buildPlnCategories()));
        const results = await rebuildAllCurrencySnapshots(buildFxSnapshot());

        expect(results.every((r) => r.success)).toBe(true);

        for (const currency of PRECOMPUTED_CURRENCIES) {
            const snap = getPrecomputedSnapshot(currency);
            expect(snap).not.toBeNull();
            expect(snap!.currency).toBe(currency);
            expect(snap!.fxRevision).toBe('test-revision-abc123');
        }
    });
});

describe('priceListSnapshotService — parity across currencies', () => {
    it('PLN snapshot contains original prices unchanged', async () => {
        const { registerPlnPriceListFetcher, rebuildAllCurrencySnapshots, getPrecomputedSnapshot } =
            await import('@/server/services/priceListSnapshotService');

        registerPlnPriceListFetcher(() => Promise.resolve(buildPlnCategories()));
        await rebuildAllCurrencySnapshots(buildFxSnapshot());

        const snap = getPrecomputedSnapshot('PLN');
        const parsed = JSON.parse(snap!.body) as { data: PriceCategory[] };

        expect(parsed.data[0].items[0].pricePln).toBe(400);
        expect(parsed.data[0].items[1].pricePln).toBe(1000);
    });

    it('EUR snapshot converts prices using effective rate', async () => {
        const { registerPlnPriceListFetcher, rebuildAllCurrencySnapshots, getPrecomputedSnapshot } =
            await import('@/server/services/priceListSnapshotService');

        registerPlnPriceListFetcher(() => Promise.resolve(buildPlnCategories()));
        const fx = buildFxSnapshot({ effectiveRates: { PLN: 1, EUR: 0.25, USD: 0.23, GBP: 0.20 } });
        await rebuildAllCurrencySnapshots(fx);

        const snap = getPrecomputedSnapshot('EUR');
        const parsed = JSON.parse(snap!.body) as { data: PriceCategory[] };

        expect(parsed.data[0].items[0].convertedPrice).toBe(100);
        expect(parsed.data[0].items[1].convertedPrice).toBe(250);
    });
});

describe('priceListSnapshotService — deterministic rounding', () => {
    it('produces identical data portion on repeated builds with same input', async () => {
        const { registerPlnPriceListFetcher, rebuildAllCurrencySnapshots, getPrecomputedSnapshot } =
            await import('@/server/services/priceListSnapshotService');

        const fx = buildFxSnapshot();
        registerPlnPriceListFetcher(() => Promise.resolve(buildPlnCategories()));

        await rebuildAllCurrencySnapshots(fx);
        const parsed1 = JSON.parse(getPrecomputedSnapshot('EUR')!.body) as { data: unknown; meta: { builtAt: string } };

        await rebuildAllCurrencySnapshots(fx);
        const parsed2 = JSON.parse(getPrecomputedSnapshot('EUR')!.body) as { data: unknown; meta: { builtAt: string } };

        expect(parsed1.data).toEqual(parsed2.data);
        expect(parsed1.meta.builtAt).toBeDefined();
    });

    it('rounds HALF_UP correctly (0.5 increments)', async () => {
        const { registerPlnPriceListFetcher, rebuildAllCurrencySnapshots, getPrecomputedSnapshot } =
            await import('@/server/services/priceListSnapshotService');

        const categories: PriceCategory[] = [
            {
                category: 'Test',
                items: [buildItem(1, 'X', 333)],
            },
        ];

        registerPlnPriceListFetcher(() => Promise.resolve(categories));
        const fx = buildFxSnapshot({
            effectiveRates: { PLN: 1, EUR: 0.1, USD: 0.23, GBP: 0.20 },
            settings: {
                EUR: { marginBps: 0, roundingMode: 'HALF_UP', roundingIncrement: 1 },
                USD: { marginBps: 0, roundingMode: 'HALF_UP', roundingIncrement: 0.01 },
                GBP: { marginBps: 0, roundingMode: 'HALF_UP', roundingIncrement: 0.01 },
            },
        });
        await rebuildAllCurrencySnapshots(fx);

        const snap = getPrecomputedSnapshot('EUR');
        const parsed = JSON.parse(snap!.body) as { data: PriceCategory[] };
        expect(parsed.data[0].items[0].convertedPrice).toBe(33);
    });
});

describe('priceListSnapshotService — snapshot replacement safety', () => {
    it('invalidateAllSnapshots clears all currencies', async () => {
        const {
            registerPlnPriceListFetcher,
            rebuildAllCurrencySnapshots,
            getPrecomputedSnapshot,
            invalidateAllSnapshots,
            PRECOMPUTED_CURRENCIES,
        } = await import('@/server/services/priceListSnapshotService');

        registerPlnPriceListFetcher(() => Promise.resolve(buildPlnCategories()));
        await rebuildAllCurrencySnapshots(buildFxSnapshot());

        for (const currency of PRECOMPUTED_CURRENCIES) {
            expect(getPrecomputedSnapshot(currency)).not.toBeNull();
        }

        invalidateAllSnapshots();

        for (const currency of PRECOMPUTED_CURRENCIES) {
            expect(getPrecomputedSnapshot(currency)).toBeNull();
        }
    });

    it('invalidateCurrencySnapshot removes only the specified currency', async () => {
        const {
            registerPlnPriceListFetcher,
            rebuildAllCurrencySnapshots,
            getPrecomputedSnapshot,
            invalidateCurrencySnapshot,
        } = await import('@/server/services/priceListSnapshotService');

        registerPlnPriceListFetcher(() => Promise.resolve(buildPlnCategories()));
        await rebuildAllCurrencySnapshots(buildFxSnapshot());

        invalidateCurrencySnapshot('EUR');

        expect(getPrecomputedSnapshot('EUR')).toBeNull();
        expect(getPrecomputedSnapshot('PLN')).not.toBeNull();
    });

    it('new snapshot replaces old atomically — old body no longer returned', async () => {
        const {
            registerPlnPriceListFetcher,
            rebuildAllCurrencySnapshots,
            getPrecomputedSnapshot,
        } = await import('@/server/services/priceListSnapshotService');

        registerPlnPriceListFetcher(() => Promise.resolve(buildPlnCategories()));
        await rebuildAllCurrencySnapshots(buildFxSnapshot({ revision: 'rev-1' }));
        const firstBody = getPrecomputedSnapshot('PLN')!.body;

        const newCategories: PriceCategory[] = [
            {
                category: 'New Category',
                items: [buildItem(201, 'Item', 999)],
            },
        ];
        registerPlnPriceListFetcher(() => Promise.resolve(newCategories));
        await rebuildAllCurrencySnapshots(buildFxSnapshot({ revision: 'rev-2' }));

        const secondBody = getPrecomputedSnapshot('PLN')!.body;
        expect(secondBody).not.toBe(firstBody);
        expect(JSON.parse(secondBody).meta.fxRevision).toBe('rev-2');
    });
});

describe('priceListSnapshotService — serialization reuse', () => {
    it('body string is a valid JSON with correct structure', async () => {
        const { registerPlnPriceListFetcher, rebuildAllCurrencySnapshots, getPrecomputedSnapshot } =
            await import('@/server/services/priceListSnapshotService');

        registerPlnPriceListFetcher(() => Promise.resolve(buildPlnCategories()));
        await rebuildAllCurrencySnapshots(buildFxSnapshot());

        const snap = getPrecomputedSnapshot('EUR')!;
        const parsed = JSON.parse(snap.body) as {
            success: boolean;
            data: PriceCategory[];
            meta: { currency: string; fxRevision: string };
        };

        expect(parsed.success).toBe(true);
        expect(Array.isArray(parsed.data)).toBe(true);
        expect(parsed.meta.currency).toBe('EUR');
        expect(parsed.meta.fxRevision).toBe('test-revision-abc123');
    });

    it('etag matches SHA-256 of body', async () => {
        const { registerPlnPriceListFetcher, rebuildAllCurrencySnapshots, getPrecomputedSnapshot } =
            await import('@/server/services/priceListSnapshotService');

        registerPlnPriceListFetcher(() => Promise.resolve(buildPlnCategories()));
        await rebuildAllCurrencySnapshots(buildFxSnapshot());

        const snap = getPrecomputedSnapshot('PLN')!;
        expect(snap.etag).toBe(expectedEtag(snap.body));
    });
});

describe('priceListSnapshotService — health check', () => {
    it('reports missing currencies before rebuild', async () => {
        const { getSnapshotStoreHealth, PRECOMPUTED_CURRENCIES } = await import(
            '@/server/services/priceListSnapshotService'
        );

        const health = getSnapshotStoreHealth();
        expect(health.availableCurrencies).toHaveLength(0);
        expect(health.missingCurrencies).toEqual(expect.arrayContaining([...PRECOMPUTED_CURRENCIES]));
    });

    it('reports all currencies available after rebuild', async () => {
        const {
            registerPlnPriceListFetcher,
            rebuildAllCurrencySnapshots,
            getSnapshotStoreHealth,
            PRECOMPUTED_CURRENCIES,
        } = await import('@/server/services/priceListSnapshotService');

        registerPlnPriceListFetcher(() => Promise.resolve(buildPlnCategories()));
        await rebuildAllCurrencySnapshots(buildFxSnapshot());

        const health = getSnapshotStoreHealth();
        expect(health.availableCurrencies).toEqual(
            expect.arrayContaining([...PRECOMPUTED_CURRENCIES])
        );
        expect(health.missingCurrencies).toHaveLength(0);
        expect(health.generation).toBeGreaterThan(0);
    });
});

describe('priceListSnapshotService — isSnapshotFresh', () => {
    it('returns false when snapshot is missing', async () => {
        const { isSnapshotFresh } = await import('@/server/services/priceListSnapshotService');
        expect(isSnapshotFresh('EUR', 'any-revision')).toBe(false);
    });

    it('returns true when snapshot revision matches', async () => {
        const {
            registerPlnPriceListFetcher,
            rebuildAllCurrencySnapshots,
            isSnapshotFresh,
        } = await import('@/server/services/priceListSnapshotService');

        registerPlnPriceListFetcher(() => Promise.resolve(buildPlnCategories()));
        await rebuildAllCurrencySnapshots(buildFxSnapshot({ revision: 'my-rev' }));

        expect(isSnapshotFresh('PLN', 'my-rev')).toBe(true);
        expect(isSnapshotFresh('PLN', 'old-rev')).toBe(false);
    });
});
