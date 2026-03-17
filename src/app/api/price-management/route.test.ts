import { describe, it, expect, vi, afterEach } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const {
    requirePriceManageMock,
    listPriceDropdownOptionsMock,
    listPriceEntriesMock,
    getPriceManagerStatsMock,
    listPriceCategoriesMock,
    createPriceEntryMock,
} = vi.hoisted(() => ({
    requirePriceManageMock: vi.fn(),
    listPriceDropdownOptionsMock: vi.fn(),
    listPriceEntriesMock: vi.fn(),
    getPriceManagerStatsMock: vi.fn(),
    listPriceCategoriesMock: vi.fn(),
    createPriceEntryMock: vi.fn(),
}));

vi.mock('./auth', () => ({
    requirePriceManage: requirePriceManageMock,
}));

vi.mock('@/server/services/priceManagementService', () => ({
    PriceManagementError: class PriceManagementError extends Error {
        statusCode: number;

        constructor(message: string, statusCode = 400) {
            super(message);
            this.statusCode = statusCode;
        }
    },
    listPriceEntries: listPriceEntriesMock,
    getPriceManagerStats: getPriceManagerStatsMock,
    listPriceCategories: listPriceCategoriesMock,
    listPriceDropdownOptions: listPriceDropdownOptionsMock,
    createPriceEntry: createPriceEntryMock,
}));

vi.mock('@/domains/price-management/validation', () => ({
    priceCreateRequestSchema: {
        parse: (value: unknown) => value,
    },
    priceEntryFiltersSchema: {
        parse: (value: unknown) => value,
    },
}));

vi.mock('../_lib/methodNotAllowed', () => ({
    methodNotAllowed: () => () =>
        NextResponse.json({ success: false, error: 'Method not allowed' }),
}));

vi.mock('@/lib/cache', () => ({
    invalidateProceduresContent: vi.fn(),
}));

import { GET } from './route';

describe('GET /api/price-management', () => {
    afterEach(() => {
        vi.resetAllMocks();
    });

    it('returns persistent dropdown options for action=dropdown-options', async () => {
        requirePriceManageMock.mockResolvedValue({
            allowed: true,
            user: { id: 1, email: 'admin@example.com' },
        });

        listPriceDropdownOptionsMock.mockResolvedValue({
            categories: ['Twarz', 'Ciało'],
            procedureNames: ['Konsultacja premium', 'Modelowanie ust'],
        });

        const request = new NextRequest(
            'http://localhost/api/price-management?action=dropdown-options',
            {
                method: 'GET',
            }
        );

        const response = await GET(request);
        const payload = await response.json();

        expect(response.status).toBe(200);
        expect(payload).toEqual({
            success: true,
            data: {
                categories: ['Twarz', 'Ciało'],
                procedureNames: ['Konsultacja premium', 'Modelowanie ust'],
            },
        });
        expect(listPriceDropdownOptionsMock).toHaveBeenCalledTimes(1);
        expect(listPriceEntriesMock).not.toHaveBeenCalled();
    });
});
