import { afterEach, describe, expect, it, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const { listProceduresMock, createProcedureMock, requireProceduresManageMock } = vi.hoisted(() => ({
    listProceduresMock: vi.fn(),
    createProcedureMock: vi.fn(),
    requireProceduresManageMock: vi.fn(),
}));

vi.mock('@/server/controllers/procedures', () => ({
    listProcedures: listProceduresMock,
    createProcedure: createProcedureMock,
}));

vi.mock('@/app/api/procedures/auth', () => ({
    requireProceduresManage: requireProceduresManageMock,
}));

import { GET } from './route';

describe('GET /api/procedures', () => {
    afterEach(() => {
        vi.resetAllMocks();
    });

    it('forwards search requests to the procedures handler without collapsing to category-only matching', async () => {
        const expectedPayload = {
            success: true,
            data: [
                {
                    id: 11,
                    name: 'Laser lifting',
                    category: 'Aesthetic medicine',
                },
            ],
        };

        listProceduresMock.mockResolvedValue(NextResponse.json(expectedPayload));

        const request = new NextRequest(
            'http://localhost/api/procedures?active_only=true&lang=en&search=laser'
        );

        const response = await GET(request);
        const payload = await response.json();

        expect(listProceduresMock).toHaveBeenCalledTimes(1);
        const forwardedRequest = listProceduresMock.mock.calls[0]?.[0] as NextRequest;
        expect(forwardedRequest.nextUrl.searchParams.get('search')).toBe('laser');
        expect(forwardedRequest.nextUrl.searchParams.get('active_only')).toBe('true');
        expect(forwardedRequest.nextUrl.searchParams.get('lang')).toBe('en');
        expect(response.status).toBe(200);
        expect(payload).toEqual(expectedPayload);
    });
});
