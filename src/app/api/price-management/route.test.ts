import { describe, it, expect, vi, afterEach } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const {
    requirePriceManageMock,
    listPriceDropdownOptionsMock,
    listPriceEntriesMock,
    getPriceManagerStatsMock,
    listPriceCategoriesMock,
    createPriceEntryMock,
    managedCreateCategoryMock,
    managedDeleteCategoryMock,
    managedCreateProcedureNameMock,
    managedDeleteProcedureNameMock,
    managedCreateSubcategoryMock,
    managedDeleteSubcategoryMock,
    managedReorderCategoriesMock,
    managedReorderCategoryEntriesMock,
    managedReorderSubcategoriesMock,
    MockPriceManagementError,
} = vi.hoisted(() => ({
    requirePriceManageMock: vi.fn(),
    listPriceDropdownOptionsMock: vi.fn(),
    listPriceEntriesMock: vi.fn(),
    getPriceManagerStatsMock: vi.fn(),
    listPriceCategoriesMock: vi.fn(),
    createPriceEntryMock: vi.fn(),
    managedCreateCategoryMock: vi.fn(),
    managedDeleteCategoryMock: vi.fn(),
    managedCreateProcedureNameMock: vi.fn(),
    managedDeleteProcedureNameMock: vi.fn(),
    managedCreateSubcategoryMock: vi.fn(),
    managedDeleteSubcategoryMock: vi.fn(),
    managedReorderCategoriesMock: vi.fn(),
    managedReorderCategoryEntriesMock: vi.fn(),
    managedReorderSubcategoriesMock: vi.fn(),
    MockPriceManagementError: class PriceManagementError extends Error {
        statusCode: number;

        constructor(message: string, statusCode = 400) {
            super(message);
            this.statusCode = statusCode;
        }
    },
}));

vi.mock('./auth', () => ({
    requirePriceManage: requirePriceManageMock,
}));

vi.mock('@/server/services/priceManagementService', () => ({
    PriceManagementError: MockPriceManagementError,
    listPriceEntries: listPriceEntriesMock,
    getPriceManagerStats: getPriceManagerStatsMock,
    listPriceCategories: listPriceCategoriesMock,
    listPriceDropdownOptions: listPriceDropdownOptionsMock,
    createPriceEntry: createPriceEntryMock,
    managedCreateCategory: managedCreateCategoryMock,
    managedDeleteCategory: managedDeleteCategoryMock,
    managedReorderCategories: managedReorderCategoriesMock,
    managedReorderCategoryEntries: managedReorderCategoryEntriesMock,
    managedCreateProcedureName: managedCreateProcedureNameMock,
    managedDeleteProcedureName: managedDeleteProcedureNameMock,
    managedListSubcategories: vi.fn(),
    managedCreateSubcategory: managedCreateSubcategoryMock,
    managedUpdateSubcategory: vi.fn(),
    managedDeleteSubcategory: managedDeleteSubcategoryMock,
    managedReorderSubcategories: managedReorderSubcategoriesMock,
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

import { GET, POST } from './route';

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
            procedureOptions: [
                {
                    id: 11,
                    name: 'Konsultacja premium',
                    slug: 'konsultacja-premium',
                    category: 'Twarz',
                    subcategory: null,
                    duration_minutes: 30,
                    is_active: true,
                },
            ],
            additionalCostLabels: ['Znieczulenie'],
            subcategories: [
                {
                    id: 1,
                    name: 'Twarz',
                    slug: 'twarz',
                    description: null,
                    order_index: 0,
                    is_visible: true,
                },
            ],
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
                procedureOptions: [
                    {
                        id: 11,
                        name: 'Konsultacja premium',
                        slug: 'konsultacja-premium',
                        category: 'Twarz',
                        subcategory: null,
                        duration_minutes: 30,
                        is_active: true,
                    },
                ],
                additionalCostLabels: ['Znieczulenie'],
                subcategories: [
                    {
                        id: 1,
                        name: 'Twarz',
                        slug: 'twarz',
                        description: null,
                        order_index: 0,
                        is_visible: true,
                    },
                ],
            },
        });
        expect(listPriceDropdownOptionsMock).toHaveBeenCalledTimes(1);
        expect(listPriceEntriesMock).not.toHaveBeenCalled();
    });
});

describe('POST /api/price-management', () => {
    afterEach(() => {
        vi.resetAllMocks();
    });

    it('creates managed category for action=create-category', async () => {
        requirePriceManageMock.mockResolvedValue({
            allowed: true,
            user: { id: 1, email: 'admin@example.com' },
        });

        managedCreateCategoryMock.mockResolvedValue({
            id: 12,
            name: 'Konsultacje',
            created_at: '2026-03-18T10:00:00.000Z',
            updated_at: '2026-03-18T10:00:00.000Z',
        });

        const request = new NextRequest('http://localhost/api/price-management', {
            method: 'POST',
            body: JSON.stringify({ action: 'create-category', name: 'Konsultacje' }),
            headers: {
                'content-type': 'application/json',
            },
        });

        const response = await POST(request);
        const payload = await response.json();

        expect(response.status).toBe(201);
        expect(payload).toEqual({
            success: true,
            data: {
                id: 12,
                name: 'Konsultacje',
                created_at: '2026-03-18T10:00:00.000Z',
                updated_at: '2026-03-18T10:00:00.000Z',
            },
        });
        expect(managedCreateCategoryMock).toHaveBeenCalledTimes(1);
        expect(managedCreateCategoryMock).toHaveBeenCalledWith('Konsultacje');
        expect(createPriceEntryMock).not.toHaveBeenCalled();
    });

    it('creates managed procedure name for action=create-procedure-name', async () => {
        requirePriceManageMock.mockResolvedValue({
            allowed: true,
            user: { id: 1, email: 'admin@example.com' },
        });

        managedCreateProcedureNameMock.mockResolvedValue({
            id: 21,
            name: 'Konsultacja premium',
            procedure_id: null,
            created_at: '2026-03-18T10:00:00.000Z',
            updated_at: '2026-03-18T10:00:00.000Z',
        });

        const request = new NextRequest('http://localhost/api/price-management', {
            method: 'POST',
            body: JSON.stringify({
                action: 'create-procedure-name',
                name: 'Konsultacja premium',
                procedure_id: null,
            }),
            headers: {
                'content-type': 'application/json',
            },
        });

        const response = await POST(request);
        const payload = await response.json();

        expect(response.status).toBe(201);
        expect(payload).toEqual({
            success: true,
            data: {
                id: 21,
                name: 'Konsultacja premium',
                procedure_id: null,
                created_at: '2026-03-18T10:00:00.000Z',
                updated_at: '2026-03-18T10:00:00.000Z',
            },
        });
        expect(managedCreateProcedureNameMock).toHaveBeenCalledTimes(1);
        expect(managedCreateProcedureNameMock).toHaveBeenCalledWith('Konsultacja premium', null);
        expect(createPriceEntryMock).not.toHaveBeenCalled();
    });

    it('returns 409 when action=create-procedure-name is duplicated', async () => {
        requirePriceManageMock.mockResolvedValue({
            allowed: true,
            user: { id: 1, email: 'admin@example.com' },
        });

        managedCreateProcedureNameMock.mockRejectedValue(
            new MockPriceManagementError('Procedure name already exists', 409)
        );

        const request = new NextRequest('http://localhost/api/price-management', {
            method: 'POST',
            body: JSON.stringify({
                action: 'create-procedure-name',
                name: 'Konsultacja premium',
                procedure_id: null,
            }),
            headers: {
                'content-type': 'application/json',
            },
        });

        const response = await POST(request);
        const payload = await response.json();

        expect(response.status).toBe(409);
        expect(payload).toEqual({
            success: false,
            error: 'Procedure name already exists',
        });
        expect(managedCreateProcedureNameMock).toHaveBeenCalledTimes(1);
        expect(createPriceEntryMock).not.toHaveBeenCalled();
    });

    it('deletes managed category for action=delete-category', async () => {
        requirePriceManageMock.mockResolvedValue({
            allowed: true,
            user: { id: 1, email: 'admin@example.com' },
        });

        const request = new NextRequest('http://localhost/api/price-management', {
            method: 'POST',
            body: JSON.stringify({ action: 'delete-category', id: 12 }),
            headers: {
                'content-type': 'application/json',
            },
        });

        const response = await POST(request);
        const payload = await response.json();

        expect(response.status).toBe(200);
        expect(payload).toEqual({ success: true });
        expect(managedDeleteCategoryMock).toHaveBeenCalledWith(12);
    });

    it('deletes managed procedure name for action=delete-procedure-name', async () => {
        requirePriceManageMock.mockResolvedValue({
            allowed: true,
            user: { id: 1, email: 'admin@example.com' },
        });

        const request = new NextRequest('http://localhost/api/price-management', {
            method: 'POST',
            body: JSON.stringify({ action: 'delete-procedure-name', id: 21 }),
            headers: {
                'content-type': 'application/json',
            },
        });

        const response = await POST(request);
        const payload = await response.json();

        expect(response.status).toBe(200);
        expect(payload).toEqual({ success: true });
        expect(managedDeleteProcedureNameMock).toHaveBeenCalledWith(
            21,
            { id: 1, email: 'admin@example.com' },
            null
        );
    });

    it('deletes managed subcategory for action=delete-subcategory', async () => {
        requirePriceManageMock.mockResolvedValue({
            allowed: true,
            user: { id: 1, email: 'admin@example.com' },
        });

        const request = new NextRequest('http://localhost/api/price-management', {
            method: 'POST',
            body: JSON.stringify({ action: 'delete-subcategory', id: 3 }),
            headers: {
                'content-type': 'application/json',
            },
        });

        const response = await POST(request);
        const payload = await response.json();

        expect(response.status).toBe(200);
        expect(payload).toEqual({ success: true });
        expect(managedDeleteSubcategoryMock).toHaveBeenCalledWith(3, null);
    });

    it('reorders managed subcategories for action=reorder-subcategories', async () => {
        requirePriceManageMock.mockResolvedValue({
            allowed: true,
            user: { id: 1, email: 'admin@example.com' },
        });

        managedReorderSubcategoriesMock.mockResolvedValue([
            {
                id: 2,
                name: 'Konsultacje',
                slug: 'konsultacje',
                description: null,
                order_index: 0,
                is_visible: true,
                is_deleted: false,
                created_at: '2026-03-18T10:00:00.000Z',
                updated_at: '2026-03-18T10:00:00.000Z',
            },
            {
                id: 1,
                name: 'Twarz',
                slug: 'twarz',
                description: null,
                order_index: 1,
                is_visible: true,
                is_deleted: false,
                created_at: '2026-03-18T10:00:00.000Z',
                updated_at: '2026-03-18T10:00:00.000Z',
            },
        ]);

        const request = new NextRequest('http://localhost/api/price-management', {
            method: 'POST',
            body: JSON.stringify({ action: 'reorder-subcategories', ids: [2, 1] }),
            headers: {
                'content-type': 'application/json',
            },
        });

        const response = await POST(request);
        const payload = await response.json();

        expect(response.status).toBe(200);
        expect(payload).toEqual({
            success: true,
            data: [
                {
                    id: 2,
                    name: 'Konsultacje',
                    slug: 'konsultacje',
                    description: null,
                    order_index: 0,
                    is_visible: true,
                    is_deleted: false,
                    created_at: '2026-03-18T10:00:00.000Z',
                    updated_at: '2026-03-18T10:00:00.000Z',
                },
                {
                    id: 1,
                    name: 'Twarz',
                    slug: 'twarz',
                    description: null,
                    order_index: 1,
                    is_visible: true,
                    is_deleted: false,
                    created_at: '2026-03-18T10:00:00.000Z',
                    updated_at: '2026-03-18T10:00:00.000Z',
                },
            ],
        });
        expect(managedReorderSubcategoriesMock).toHaveBeenCalledWith([2, 1]);
    });
});
