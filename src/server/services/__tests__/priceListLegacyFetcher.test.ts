import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/logger', () => ({
    log: {
        info: vi.fn(),
        warn: vi.fn(),
        error: vi.fn(),
        debug: vi.fn(),
    },
}));

import { fetchCennikDataLegacy } from '@/server/services/priceListLegacyFetcher';

describe('fetchCennikDataLegacy', () => {
    let fetchSpy: ReturnType<typeof vi.spyOn>;

    beforeEach(() => {
        fetchSpy = vi.spyOn(globalThis, 'fetch');
    });

    afterEach(() => {
        fetchSpy.mockRestore();
    });

    function mockEndpoint(
        url: string,
        payload: unknown,
        init: ResponseInit = { status: 200 }
    ): void {
        fetchSpy.mockImplementationOnce(async (input: RequestInfo | URL) => {
            const requested =
                typeof input === 'string' ? input : (input as URL | Request).toString();
            if (!requested.includes(url)) {
                throw new Error(
                    `unexpected fetch URL: ${requested} (expected to contain ${url})`
                );
            }
            return new Response(JSON.stringify(payload), {
                ...init,
                headers: {
                    'content-type': 'application/json; charset=utf-8',
                    ...(init.headers ?? {}),
                },
            });
        });
    }

    it('returns empty payload when baseUrl is not configured', async () => {
        const payload = await fetchCennikDataLegacy({ baseUrl: '', locale: 'pl' });

        expect(payload).toEqual({
            priceList: { data: [], meta: null },
            pricingDoctors: [],
            sectionBackgroundUrl: null,
            procedureCategories: [],
        });
        expect(fetchSpy).not.toHaveBeenCalled();
    });

    it('assembles the full /cennik payload from the four endpoints', async () => {
        mockEndpoint('/api/procedures/price-list', {
            data: [{ category: 'A', items: [] }],
            meta: {
                baseCurrency: 'PLN',
                requestedCurrency: 'PLN',
                effectiveCurrency: 'PLN',
                rateSource: null,
                ratesFetchedAt: null,
                ratesStale: false,
                fallbackApplied: false,
                marginBps: 0,
            },
        });
        mockEndpoint('/api/procedures/doctors', {
            success: true,
            data: [{ id: 1, name: 'Dr X' }],
        });
        mockEndpoint('/api/section-backgrounds/price-list', {
            success: true,
            data: { url: 'https://cdn/bg.webp' },
        });
        mockEndpoint('/api/procedure-categories', {
            success: true,
            data: [{ id: 10, name: 'Plastic', slug: 'plastic' }],
        });

        const payload = await fetchCennikDataLegacy({
            baseUrl: 'https://amc.test',
            locale: 'pl',
        });

        expect(payload.priceList.data).toHaveLength(1);
        expect(payload.priceList.meta?.baseCurrency).toBe('PLN');
        expect(payload.pricingDoctors).toHaveLength(1);
        expect(payload.sectionBackgroundUrl).toBe('https://cdn/bg.webp');
        expect(payload.procedureCategories).toHaveLength(1);
    });

    it('appends ?lang= for non-Polish locales', async () => {
        mockEndpoint('/api/procedures/price-list?lang=de', {
            data: [],
            meta: null,
        });
        mockEndpoint('/api/procedures/doctors', { success: true, data: [] });
        mockEndpoint('/api/section-backgrounds/price-list', {
            success: true,
            data: null,
        });
        mockEndpoint('/api/procedure-categories', { success: true, data: [] });

        await fetchCennikDataLegacy({
            baseUrl: 'https://amc.test',
            locale: 'de',
        });

        const priceListCall = fetchSpy.mock.calls.find(
            (call: Parameters<typeof fetch>) => {
                const url = call[0];
                return String(url).includes('/api/procedures/price-list');
            }
        );
        expect(String(priceListCall?.[0] ?? '')).toContain('?lang=de');
    });

    it('falls back to empty arrays when individual endpoints 500', async () => {
        mockEndpoint('/api/procedures/price-list', '', { status: 500 });
        mockEndpoint('/api/procedures/doctors', '', { status: 500 });
        mockEndpoint('/api/section-backgrounds/price-list', '', { status: 500 });
        mockEndpoint('/api/procedure-categories', '', { status: 500 });

        const payload = await fetchCennikDataLegacy({
            baseUrl: 'https://amc.test',
            locale: 'pl',
        });

        expect(payload.priceList).toEqual({ data: [], meta: null });
        expect(payload.pricingDoctors).toEqual([]);
        expect(payload.sectionBackgroundUrl).toBeNull();
        expect(payload.procedureCategories).toEqual([]);
    });

    it('handles null-body section-background responses gracefully', async () => {
        mockEndpoint('/api/procedures/price-list', { data: [], meta: null });
        mockEndpoint('/api/procedures/doctors', { success: true, data: [] });
        mockEndpoint('/api/section-backgrounds/price-list', {
            success: true,
            data: null,
        });
        mockEndpoint('/api/procedure-categories', { success: true, data: [] });

        const payload = await fetchCennikDataLegacy({
            baseUrl: 'https://amc.test',
            locale: 'pl',
        });

        expect(payload.sectionBackgroundUrl).toBeNull();
    });

    it('fails soft to empty payload when fetch itself throws', async () => {
        fetchSpy.mockRejectedValue(new Error('network down'));

        const payload = await fetchCennikDataLegacy({
            baseUrl: 'https://amc.test',
            locale: 'pl',
        });

        expect(payload.priceList).toEqual({ data: [], meta: null });
        expect(payload.pricingDoctors).toEqual([]);
        expect(payload.procedureCategories).toEqual([]);
    });
});
