import { afterEach, describe, expect, it, vi } from 'vitest';

const { queryMock } = vi.hoisted(() => ({
    queryMock: vi.fn(),
}));

vi.mock('@/db/drizzle', () => ({
    query: queryMock,
    pool: {
        query: queryMock,
        connect: vi.fn(),
    },
}));

vi.mock('@/lib/logger', () => ({
    log: {
        warn: vi.fn(),
        info: vi.fn(),
        error: vi.fn(),
        debug: vi.fn(),
    },
}));

vi.mock('@/server/repositories/priceCatalog.repository', () => ({
    ensurePriceCatalogReady: vi.fn(),
}));

import { createProcedure } from '@/server/repositories/procedures.repository';

describe('procedures.repository legacy schema compatibility', () => {
    afterEach(() => {
        vi.resetAllMocks();
    });

    it('falls back to legacy insert when all-columns insert fails with legacy type/input errors', async () => {
        queryMock.mockResolvedValueOnce({ rows: [] });
        queryMock.mockRejectedValueOnce({
            code: '22P02',
            message: 'malformed array literal: "[]"',
        });
        queryMock.mockResolvedValueOnce({ rows: [{ id: 321 }] });

        const result = await createProcedure({
            name: 'Test Procedure',
            slug: 'test-procedure',
            category: null,
            subcategory: null,
            description: null,
            detailedDescription: null,
            requirements: null,
            preparations: null,
            contraindications: null,
            adverseEvents: null,
            price: null,
            priceText: null,
            pricingConfig: null,
            durationMinutes: 60,
            imageUrl: null,
            isActive: true,
            isFeatured: false,
            staffIdsJson: '[]',
            serviceId: null,
            seoTitle: null,
            seoDescription: null,
            seoKeywords: null,
            canonicalUrl: null,
            ogTitle: null,
            ogDescription: null,
            ogImageUrl: null,
            ogImageAlt: null,
            imageAlt: null,
            seoScore: 0,
        });

        expect(result).toBe(321);
        expect(queryMock).toHaveBeenCalledTimes(3);

        const legacyInsertCall = queryMock.mock.calls[2];
        expect(String(legacyInsertCall?.[0])).toContain('INSERT INTO procedures');
        expect(String(legacyInsertCall?.[0])).not.toContain('staff_ids');
    });

    it('retries with price 0 when legacy production schema still requires procedures.price', async () => {
        queryMock.mockResolvedValueOnce({ rows: [] });
        queryMock.mockRejectedValueOnce({
            code: '23502',
            message:
                'null value in column "price" of relation "procedures" violates not-null constraint',
        });
        queryMock.mockResolvedValueOnce({ rows: [{ id: 654 }] });

        const result = await createProcedure({
            name: 'Legacy Price Procedure',
            slug: 'legacy-price-procedure',
            category: null,
            subcategory: null,
            description: null,
            detailedDescription: null,
            requirements: null,
            preparations: null,
            contraindications: null,
            adverseEvents: null,
            price: null,
            priceText: null,
            pricingConfig: null,
            durationMinutes: 60,
            imageUrl: null,
            isActive: true,
            isFeatured: false,
            staffIdsJson: '[]',
            serviceId: null,
            seoTitle: null,
            seoDescription: null,
            seoKeywords: null,
            canonicalUrl: null,
            ogTitle: null,
            ogDescription: null,
            ogImageUrl: null,
            ogImageAlt: null,
            imageAlt: null,
            seoScore: 0,
        });

        expect(result).toBe(654);
        expect(queryMock).toHaveBeenCalledTimes(3);
        expect(queryMock.mock.calls[1]?.[1]?.[10]).toBeNull();
        expect(queryMock.mock.calls[2]?.[1]?.[10]).toBe(0);
    });
});
