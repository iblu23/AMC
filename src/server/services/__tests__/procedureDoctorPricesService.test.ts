import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const {
    createProcedureDoctorPriceMock,
    findProcedureDoctorPriceByIdMock,
    findProcedureDoctorPriceForStaffAndProcedureMock,
    findStaffByIdMock,
    queryMock,
} = vi.hoisted(() => ({
    createProcedureDoctorPriceMock: vi.fn(),
    findProcedureDoctorPriceByIdMock: vi.fn(),
    findProcedureDoctorPriceForStaffAndProcedureMock: vi.fn(),
    findStaffByIdMock: vi.fn(),
    queryMock: vi.fn(),
}));

vi.mock('@/db/drizzle', () => ({
    query: queryMock,
}));

vi.mock('@/server/repositories/procedureDoctorPrices.repository', async () => {
    const actual = await vi.importActual<
        typeof import('@/server/repositories/procedureDoctorPrices.repository')
    >('@/server/repositories/procedureDoctorPrices.repository');

    return {
        ...actual,
        createProcedureDoctorPrice: createProcedureDoctorPriceMock,
        findProcedureDoctorPriceById: findProcedureDoctorPriceByIdMock,
        findProcedureDoctorPriceForStaffAndProcedure:
            findProcedureDoctorPriceForStaffAndProcedureMock,
    };
});

vi.mock('@/server/repositories/staff.repository', async () => {
    const actual = await vi.importActual<typeof import('@/server/repositories/staff.repository')>(
        '@/server/repositories/staff.repository'
    );

    return {
        ...actual,
        findStaffById: findStaffByIdMock,
    };
});

import {
    applyProcedureDoctorPriceOverride,
    createProcedureDoctorPriceInService,
    ProcedureDoctorPricesDomainError,
} from '@/server/services/procedureDoctorPricesService';

describe('procedureDoctorPricesService', () => {
    beforeEach(() => {
        queryMock.mockResolvedValue({ rows: [] });
    });

    afterEach(() => {
        vi.clearAllMocks();
    });

    it('applies doctor override price precedence while preserving doctor metadata', () => {
        const result = applyProcedureDoctorPriceOverride(
            {
                id: 12,
                name: 'Facelift',
                price: 20000,
                price_text: '20 000 PLN',
                pricing_config: {
                    version: 1,
                    baseCurrency: 'PLN',
                    groups: [
                        {
                            id: 'base-group',
                            key: 'base-group',
                            label: { pl: 'Cena podstawowa' },
                            selectionMode: 'multiple',
                            components: [
                                {
                                    id: 'base-component',
                                    key: 'base-component',
                                    type: 'base',
                                    label: { pl: 'Zabieg' },
                                    amountPln: 20000,
                                    chargeType: 'included',
                                    recurrence: 'one_time',
                                    defaultSelected: true,
                                    required: true,
                                },
                            ],
                        },
                    ],
                },
            },
            {
                id: 88,
                price_catalog_entry_id: 12,
                procedure_id: 12,
                linked_procedure_id: 12,
                staff_id: 7,
                price: 23500,
                price_text: '23 500 PLN • konsultacja w cenie',
                pricing_config: null,
                created_at: '2026-03-12T10:00:00.000Z',
                updated_at: '2026-03-12T10:00:00.000Z',
                procedure_name: 'Facelift',
                procedure_slug: 'facelift',
                procedure_category: 'Twarz',
                default_price: 20000,
                default_price_text: '20 000 PLN',
                default_pricing_config: null,
                staff_name: 'Dr Anna Kowalska',
                staff_title: 'Chirurg plastyczny',
                price_mode: 'exact' as const,
                price_range_min: null,
                price_range_max: null,
            }
        );

        expect(result.meta).toEqual({
            priceSource: 'doctor',
            staffId: 7,
            staffName: 'Dr Anna Kowalska',
            doctorPriceId: 88,
        });
        expect(result.procedure.price).toBe(23500);
        expect(result.procedure.price_text).toBe('23 500 PLN • konsultacja w cenie');
    });

    it('rejects duplicate doctor pricing entries for the same procedure', async () => {
        queryMock.mockResolvedValueOnce({
            rows: [
                {
                    price_catalog_entry_id: 12,
                    linked_procedure_id: 12,
                    price: 20000,
                    price_text: '20 000 PLN',
                    pricing_config: null,
                },
            ],
        });
        findStaffByIdMock.mockResolvedValue({
            id: 7,
            is_active: 1,
            is_doctor: 1,
        });
        findProcedureDoctorPriceForStaffAndProcedureMock.mockResolvedValue({
            id: 99,
            procedure_id: 12,
            staff_id: 7,
        });

        await expect(
            createProcedureDoctorPriceInService({
                procedure_id: 12,
                staff_id: 7,
                price: 23500,
                price_text: '23 500 PLN',
                pricing_config: null,
            })
        ).rejects.toBeInstanceOf(ProcedureDoctorPricesDomainError);

        expect(createProcedureDoctorPriceMock).not.toHaveBeenCalled();
    });

    it('creates a doctor override with synced pricing config when no custom config is provided', async () => {
        queryMock.mockResolvedValueOnce({
            rows: [
                {
                    price_catalog_entry_id: 12,
                    linked_procedure_id: 12,
                    price: 20000,
                    price_text: '20 000 PLN',
                    pricing_config: {
                        version: 1,
                        baseCurrency: 'PLN',
                        groups: [
                            {
                                id: 'base-group',
                                key: 'base-group',
                                label: { pl: 'Cena podstawowa' },
                                selectionMode: 'multiple',
                                components: [
                                    {
                                        id: 'base-component',
                                        key: 'base-component',
                                        type: 'base',
                                        label: { pl: 'Zabieg' },
                                        amountPln: 20000,
                                        chargeType: 'included',
                                        recurrence: 'one_time',
                                        defaultSelected: true,
                                        required: true,
                                    },
                                ],
                            },
                        ],
                    },
                },
            ],
        });
        findStaffByIdMock.mockResolvedValue({ id: 7, is_active: 1, is_doctor: 1 });
        findProcedureDoctorPriceForStaffAndProcedureMock.mockResolvedValue(null);
        createProcedureDoctorPriceMock.mockResolvedValue(501);
        findProcedureDoctorPriceByIdMock.mockResolvedValue({
            id: 501,
            procedure_id: 12,
            staff_id: 7,
            price: 23500,
            price_text: '23 500 PLN',
            pricing_config: null,
            created_at: '2026-03-12T10:00:00.000Z',
            updated_at: '2026-03-12T10:00:00.000Z',
            procedure_name: 'Facelift',
            procedure_slug: 'facelift',
            procedure_category: 'Twarz',
            default_price: 20000,
            default_price_text: '20 000 PLN',
            default_pricing_config: null,
            staff_name: 'Dr Anna Kowalska',
            staff_title: 'Chirurg plastyczny',
            price_mode: 'exact' as const,
            price_range_min: null,
            price_range_max: null,
        });

        await createProcedureDoctorPriceInService({
            procedure_id: 12,
            staff_id: 7,
            price: 23500,
            price_text: '23 500 PLN',
            pricing_config: null,
        });

        expect(createProcedureDoctorPriceMock).toHaveBeenCalledWith(
            expect.objectContaining({
                procedureId: 12,
                staffId: 7,
                price: 23500,
                priceText: '23 500 PLN',
                pricingConfig: expect.objectContaining({
                    groups: [
                        expect.objectContaining({
                            components: [
                                expect.objectContaining({
                                    amountPln: 23500,
                                }),
                            ],
                        }),
                    ],
                }),
            })
        );
    });

    it('creates doctor override for standalone price-manager entry without procedures-manager record', async () => {
        queryMock.mockResolvedValueOnce({
            rows: [
                {
                    price_catalog_entry_id: 77,
                    linked_procedure_id: null,
                    price: 1500,
                    price_text: '1 500 PLN',
                    pricing_config: null,
                },
            ],
        });
        findStaffByIdMock.mockResolvedValue({ id: 5, is_active: 1, is_doctor: 1 });
        findProcedureDoctorPriceForStaffAndProcedureMock.mockResolvedValue(null);
        createProcedureDoctorPriceMock.mockResolvedValue(902);
        findProcedureDoctorPriceByIdMock.mockResolvedValue({
            id: 902,
            price_catalog_entry_id: 77,
            procedure_id: 77,
            linked_procedure_id: null,
            staff_id: 5,
            price: 1700,
            price_text: '1 700 PLN',
            pricing_config: null,
            created_at: '2026-03-12T10:00:00.000Z',
            updated_at: '2026-03-12T10:00:00.000Z',
            procedure_name: 'Standalone price entry',
            procedure_slug: 'standalone-price-entry',
            procedure_category: 'Inne',
            default_price: 1500,
            default_price_text: '1 500 PLN',
            default_pricing_config: null,
            staff_name: 'Dr Jan Nowak',
            staff_title: 'Lekarz',
            price_mode: 'exact' as const,
            price_range_min: null,
            price_range_max: null,
        });

        await createProcedureDoctorPriceInService({
            procedure_id: 77,
            staff_id: 5,
            price: 1700,
            price_text: '1 700 PLN',
            pricing_config: null,
        });

        expect(createProcedureDoctorPriceMock).toHaveBeenCalledWith(
            expect.objectContaining({
                procedureId: 77,
                staffId: 5,
                price: 1700,
            })
        );
    });
});
