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
    assertSchemaReady: vi.fn(),
}));

import {
    createProcedure,
    findProcedureById,
    listProcedures,
} from '@/server/repositories/procedures.repository';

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

    it('falls back to a compatibility select when listing procedures hits missing modern columns', async () => {
        queryMock
            .mockRejectedValueOnce({
                code: '42703',
                message: 'column "duration" does not exist',
            })
            .mockResolvedValueOnce({
                rows: [
                    {
                        id: 12,
                        name: 'Legacy Procedure',
                        slug: 'legacy-procedure',
                        duration: null,
                        recovery_time: null,
                        results: null,
                        price_range: null,
                        before_after_images: null,
                        is_active: 1,
                        service_name: 'Consultation',
                    },
                ],
            });

        const result = await listProcedures(true);

        expect(queryMock).toHaveBeenCalledTimes(2);
        expect(String(queryMock.mock.calls[1]?.[0])).toContain('NULL::text AS duration');
        expect(result).toHaveLength(1);
        expect(result[0]).toMatchObject({
            id: 12,
            slug: 'legacy-procedure',
            service_name: 'Consultation',
            duration: null,
        });
    });

    it('orders procedures by managed category and subcategory indices before procedure order_index', async () => {
        queryMock.mockResolvedValueOnce({ rows: [] });

        await listProcedures(true);

        expect(queryMock).toHaveBeenCalledTimes(1);
        const sql = String(queryMock.mock.calls[0]?.[0]);
        expect(sql).toContain('LEFT JOIN procedure_categories pc');
        expect(sql).toContain('LEFT JOIN price_manager_subcategory_options pms');
        expect(sql).toContain('pc.order_index ASC');
        expect(sql).toContain('pms.order_index ASC');
        expect(sql).toContain("LOWER('Ogólne')");
        expect(sql).toContain('p.order_index ASC');
    });

    it('falls back to a compatibility select when fetching a procedure by id hits missing modern columns', async () => {
        queryMock
            .mockRejectedValueOnce({
                code: '42703',
                message: 'column "before_after_images" does not exist',
            })
            .mockResolvedValueOnce({
                rows: [
                    {
                        id: 44,
                        name: 'Legacy Lookup Procedure',
                        slug: 'legacy-lookup-procedure',
                        before_after_images: null,
                        pricing_config: null,
                        staff_ids: '[]',
                    },
                ],
            });

        const result = await findProcedureById(44);

        expect(queryMock).toHaveBeenCalledTimes(2);
        expect(String(queryMock.mock.calls[1]?.[0])).toContain('NULL::json AS before_after_images');
        expect(result).toMatchObject({
            id: 44,
            slug: 'legacy-lookup-procedure',
            before_after_images: null,
        });
    });

    it('uses a NULL category_id in compatibility selects for schemas that do not have procedures.category_id', async () => {
        queryMock
            .mockRejectedValueOnce({
                code: '42703',
                message: 'column "category_id" does not exist',
            })
            .mockResolvedValueOnce({
                rows: [
                    {
                        id: 77,
                        name: 'Category-less Legacy Procedure',
                        slug: 'category-less-legacy-procedure',
                        category_id: null,
                        before_after_images: null,
                        pricing_config: null,
                        staff_ids: '[]',
                    },
                ],
            });

        const result = await findProcedureById(77);

        expect(queryMock).toHaveBeenCalledTimes(2);
        expect(String(queryMock.mock.calls[1]?.[0])).toContain('NULL::integer AS category_id');
        expect(result).toMatchObject({
            id: 77,
            slug: 'category-less-legacy-procedure',
            category_id: null,
        });
    });
});
