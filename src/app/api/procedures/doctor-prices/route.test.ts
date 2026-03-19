import { afterEach, describe, expect, it, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const {
    requireServicesManageMock,
    verifyTokenFromRequestMock,
    ensurePriceCatalogReadyMock,
    findStaffByIdMock,
    recordPriceAuditEntryMock,
    queryMock,
    invalidateProceduresContentMock,
} = vi.hoisted(() => ({
    requireServicesManageMock: vi.fn(),
    verifyTokenFromRequestMock: vi.fn(),
    ensurePriceCatalogReadyMock: vi.fn(),
    findStaffByIdMock: vi.fn(),
    recordPriceAuditEntryMock: vi.fn(),
    queryMock: vi.fn(),
    invalidateProceduresContentMock: vi.fn(),
}));

vi.mock('@/app/api/procedures/auth', () => ({
    requireServicesManage: requireServicesManageMock,
}));

vi.mock('@/server/services/authService', () => ({
    verifyTokenFromRequest: verifyTokenFromRequestMock,
}));

vi.mock('@/server/repositories/priceCatalog.repository', () => ({
    ensurePriceCatalogReady: ensurePriceCatalogReadyMock,
}));

vi.mock('@/server/repositories/staff.repository', () => ({
    findStaffById: findStaffByIdMock,
}));

vi.mock('@/server/services/priceAuditService', () => ({
    recordPriceAuditEntry: recordPriceAuditEntryMock,
}));

vi.mock('@/db/drizzle', () => ({
    query: queryMock,
}));

vi.mock('@/lib/cache/invalidation', () => ({
    invalidateProceduresContent: invalidateProceduresContentMock,
}));

import { POST } from './route';

describe('POST /api/procedures/doctor-prices', () => {
    afterEach(() => {
        vi.resetAllMocks();
    });

    it('creates doctor override for standalone price catalog entry id', async () => {
        requireServicesManageMock.mockResolvedValue({
            allowed: true,
            response: NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 }),
        });
        verifyTokenFromRequestMock.mockReturnValue({ id: 1, email: 'admin@amc.test' });
        ensurePriceCatalogReadyMock.mockResolvedValue(undefined);
        findStaffByIdMock.mockResolvedValue({ id: 5, is_active: 1, is_doctor: 1 });
        recordPriceAuditEntryMock.mockResolvedValue(undefined);
        invalidateProceduresContentMock.mockReturnValue(undefined);

        queryMock.mockImplementation(async (sql: string) => {
            if (sql.includes('id AS price_catalog_entry_id')) {
                return {
                    rows: [
                        {
                            price_catalog_entry_id: 77,
                            linked_procedure_id: null,
                            price: 1500,
                            price_text: '1 500 PLN',
                            pricing_config: null,
                        },
                    ],
                };
            }

            if (
                sql.includes('FROM price_catalog_doctor_overrides pcdo') &&
                sql.includes('WHERE pcdo.staff_id = $1')
            ) {
                return { rows: [] };
            }

            if (
                sql.includes('SELECT id, procedure_id') &&
                sql.includes('FROM price_catalog_entries')
            ) {
                return { rows: [{ id: 77, procedure_id: null }] };
            }

            if (sql.includes('INSERT INTO price_catalog_doctor_overrides')) {
                return { rows: [{ id: 901 }] };
            }

            if (
                sql.includes('FROM price_catalog_doctor_overrides pcdo') &&
                sql.includes('WHERE pcdo.id = $1')
            ) {
                return {
                    rows: [
                        {
                            id: 901,
                            price_catalog_entry_id: 77,
                            procedure_id: 77,
                            linked_procedure_id: null,
                            staff_id: 5,
                            price: 1700,
                            price_text: '1 700 PLN',
                            pricing_config: null,
                            created_at: '2026-03-16T10:00:00.000Z',
                            updated_at: '2026-03-16T10:00:00.000Z',
                            procedure_name: 'Standalone entry',
                            procedure_slug: 'standalone-entry',
                            procedure_category: 'Inne',
                            default_price: 1500,
                            default_price_text: '1 500 PLN',
                            default_pricing_config: null,
                            staff_name: 'Dr Jan Nowak',
                            staff_title: 'Lekarz',
                        },
                    ],
                };
            }

            return { rows: [] };
        });

        const request = new NextRequest('http://localhost/api/procedures/doctor-prices', {
            method: 'POST',
            headers: {
                'content-type': 'application/json',
                'x-forwarded-for': '127.0.0.1',
                'user-agent': 'vitest',
            },
            body: JSON.stringify({
                procedure_id: 77,
                staff_id: 5,
                price: 1700,
                price_text: '1 700 PLN',
                pricing_config: null,
            }),
        });

        const response = await POST(request);
        const payload = await response.json();

        expect(response.status).toBe(201);
        expect(payload.success).toBe(true);
        expect(payload.data?.id).toBe(901);
        expect(findStaffByIdMock).toHaveBeenCalledWith(5);
        expect(recordPriceAuditEntryMock).toHaveBeenCalledTimes(1);
    });
});
