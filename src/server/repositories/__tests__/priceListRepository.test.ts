import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { findManyMock, findFirstMock, listPricingDoctorsMock } = vi.hoisted(() => ({
    findManyMock: vi.fn(),
    findFirstMock: vi.fn(),
    listPricingDoctorsMock: vi.fn(),
}));

vi.mock('@/db/drizzle', () => ({
    db: {
        query: {
            procedureCategories: {
                findMany: findManyMock,
            },
            sectionBackgrounds: {
                findFirst: findFirstMock,
            },
        },
    },
}));

vi.mock('@/lib/logger', () => ({
    log: {
        debug: vi.fn(),
        info: vi.fn(),
        warn: vi.fn(),
        error: vi.fn(),
    },
}));

vi.mock('@/server/repositories/procedureDoctorPrices.repository', () => ({
    listPricingDoctors: listPricingDoctorsMock,
}));

import {
    getProcedureCategoriesFromDb,
    getPricingDoctorsFromDb,
    getSectionBackgroundFromDb,
    PriceListRepositoryImpl,
} from '@/server/repositories/priceListRepository';

describe('priceListRepository', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    afterEach(() => {
        vi.resetAllMocks();
    });

    describe('getProcedureCategoriesFromDb', () => {
        it('maps active Drizzle rows to the ProcedureCategory DTO', async () => {
            const createdAt = new Date('2026-01-02T10:00:00.000Z');
            const updatedAt = new Date('2026-01-03T12:00:00.000Z');

            findManyMock.mockResolvedValueOnce([
                {
                    id: 1,
                    name: 'Plastic Surgery',
                    slug: 'plastic-surgery',
                    description: 'desc',
                    backgroundImageUrl: 'https://cdn.example.com/bg.webp',
                    iconUrl: 'https://cdn.example.com/icon.svg',
                    orderIndex: 10,
                    isActive: 1,
                    createdAt,
                    updatedAt,
                },
                {
                    id: 2,
                    name: 'Aesthetic',
                    slug: 'aesthetic',
                    description: null,
                    backgroundImageUrl: null,
                    iconUrl: null,
                    orderIndex: 20,
                    isActive: 1,
                    createdAt,
                    updatedAt,
                },
            ]);

            const result = await getProcedureCategoriesFromDb();

            expect(findManyMock).toHaveBeenCalledTimes(1);
            expect(result).toHaveLength(2);
            expect(result[0]).toEqual({
                id: 1,
                name: 'Plastic Surgery',
                slug: 'plastic-surgery',
                description: 'desc',
                icon_url: 'https://cdn.example.com/icon.svg',
                background_image_url: 'https://cdn.example.com/bg.webp',
                order_index: 10,
                is_active: true,
                created_at: createdAt.toISOString(),
                updated_at: updatedAt.toISOString(),
            });
            expect(result[1].description).toBeUndefined();
            expect(result[1].icon_url).toBeUndefined();
            expect(result[1].background_image_url).toBeUndefined();
            expect(result[1].is_active).toBe(true);
        });

        it('normalizes string timestamps returned by legacy drivers', async () => {
            findManyMock.mockResolvedValueOnce([
                {
                    id: 99,
                    name: 'Legacy Row',
                    slug: 'legacy',
                    description: null,
                    backgroundImageUrl: null,
                    iconUrl: null,
                    orderIndex: 0,
                    isActive: 1,
                    createdAt: '2026-01-02T10:00:00.000Z',
                    updatedAt: '2026-01-02T11:00:00.000Z',
                },
            ]);

            const result = await getProcedureCategoriesFromDb();

            expect(result[0].created_at).toBe(new Date('2026-01-02T10:00:00.000Z').toISOString());
            expect(result[0].updated_at).toBe(new Date('2026-01-02T11:00:00.000Z').toISOString());
        });

        it('falls back to the epoch for malformed timestamp inputs', async () => {
            findManyMock.mockResolvedValueOnce([
                {
                    id: 3,
                    name: 'Bad Timestamps',
                    slug: 'bad',
                    description: null,
                    backgroundImageUrl: null,
                    iconUrl: null,
                    orderIndex: 0,
                    isActive: 1,
                    createdAt: 'not-a-date',
                    updatedAt: null,
                },
            ]);

            const result = await getProcedureCategoriesFromDb();

            expect(result[0].created_at).toBe(new Date(0).toISOString());
            expect(result[0].updated_at).toBe(new Date(0).toISOString());
        });

        it('returns an empty array when the database query throws (fail-soft)', async () => {
            findManyMock.mockRejectedValueOnce(new Error('db offline'));

            const result = await getProcedureCategoriesFromDb();

            expect(result).toEqual([]);
        });

        it('handles an empty result set without crashing', async () => {
            findManyMock.mockResolvedValueOnce([]);

            const result = await getProcedureCategoriesFromDb();

            expect(result).toEqual([]);
        });
    });

    describe('getPricingDoctorsFromDb', () => {
        it('normalizes doctor rows to the PricingDoctor DTO and preserves override counts', async () => {
            listPricingDoctorsMock.mockResolvedValueOnce([
                {
                    id: 10,
                    name: 'Dr Artur Śliwiński',
                    title: 'Chirurg plastyczny',
                    specialization: 'Plastic surgery',
                    image_url: 'https://cdn/doc.jpg',
                    is_active: 1,
                    order_index: 1,
                    created_at: new Date('2026-01-01T00:00:00Z'),
                    updated_at: new Date('2026-01-01T00:00:00Z'),
                    override_count: 3,
                    procedure_count: 12,
                },
                {
                    id: 11,
                    name: 'Dr A',
                    title: null,
                    specialization: null,
                    image_url: null,
                    is_active: 1,
                    order_index: 2,
                    created_at: new Date(),
                    updated_at: new Date(),
                    override_count: 0,
                    procedure_count: 0,
                },
            ]);

            const result = await getPricingDoctorsFromDb();

            expect(listPricingDoctorsMock).toHaveBeenCalledTimes(1);
            expect(result).toEqual([
                {
                    id: 10,
                    name: 'Dr Artur Śliwiński',
                    title: 'Chirurg plastyczny',
                    specialization: 'Plastic surgery',
                    image_url: 'https://cdn/doc.jpg',
                    override_count: 3,
                    procedure_count: 12,
                },
                {
                    id: 11,
                    name: 'Dr A',
                    title: null,
                    specialization: null,
                    image_url: null,
                    override_count: 0,
                    procedure_count: 0,
                },
            ]);
        });

        it('fills missing optional fields with null / 0 defaults', async () => {
            listPricingDoctorsMock.mockResolvedValueOnce([
                {
                    id: 12,
                    name: 'Dr X',
                    title: undefined,
                    specialization: undefined,
                    image_url: undefined,
                    is_active: 1,
                    order_index: 3,
                    created_at: new Date(),
                    updated_at: new Date(),
                },
            ] as unknown as Awaited<ReturnType<typeof listPricingDoctorsMock>>);

            const [doctor] = await getPricingDoctorsFromDb();

            expect(doctor.title).toBeNull();
            expect(doctor.specialization).toBeNull();
            expect(doctor.image_url).toBeNull();
            expect(doctor.override_count).toBe(0);
            expect(doctor.procedure_count).toBe(0);
        });

        it('returns an empty array when the pricing-doctors query throws', async () => {
            listPricingDoctorsMock.mockRejectedValueOnce(new Error('schema missing'));

            const result = await getPricingDoctorsFromDb();

            expect(result).toEqual([]);
        });
    });

    describe('getSectionBackgroundFromDb', () => {
        it('returns the stored URL when the row exists', async () => {
            findFirstMock.mockResolvedValueOnce({ url: 'https://cdn/bg.webp' });

            const result = await getSectionBackgroundFromDb('price-list');

            expect(findFirstMock).toHaveBeenCalledTimes(1);
            expect(result).toBe('https://cdn/bg.webp');
        });

        it('returns null when no background row is configured', async () => {
            findFirstMock.mockResolvedValueOnce(undefined);

            const result = await getSectionBackgroundFromDb('price-list');

            expect(result).toBeNull();
        });

        it('returns null for invalid pageKey input without touching the database', async () => {
            const result = await getSectionBackgroundFromDb('' as unknown as string);

            expect(findFirstMock).not.toHaveBeenCalled();
            expect(result).toBeNull();
        });

        it('fails soft and returns null on database error', async () => {
            findFirstMock.mockRejectedValueOnce(new Error('connection refused'));

            const result = await getSectionBackgroundFromDb('price-list');

            expect(result).toBeNull();
        });
    });

    describe('PriceListRepositoryImpl', () => {
        it('delegates all three methods to the underlying query functions', async () => {
            findManyMock.mockResolvedValueOnce([]);
            listPricingDoctorsMock.mockResolvedValueOnce([]);
            findFirstMock.mockResolvedValueOnce({ url: null });

            const repository = new PriceListRepositoryImpl();

            const [categories, doctors, background] = await Promise.all([
                repository.getProcedureCategories(),
                repository.getPricingDoctors(),
                repository.getSectionBackground('price-list'),
            ]);

            expect(categories).toEqual([]);
            expect(doctors).toEqual([]);
            expect(background).toBeNull();

            expect(findManyMock).toHaveBeenCalledTimes(1);
            expect(listPricingDoctorsMock).toHaveBeenCalledTimes(1);
            expect(findFirstMock).toHaveBeenCalledTimes(1);
        });
    });
});
