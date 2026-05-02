import { afterEach, describe, expect, it, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const { getProcedureMock, updateProcedureMock, removeProcedureMock, withErrorHandlingMock } =
    vi.hoisted(() => ({
        getProcedureMock: vi.fn(),
        updateProcedureMock: vi.fn(),
        removeProcedureMock: vi.fn(),
        withErrorHandlingMock: vi.fn(
            (fn: (...args: unknown[]) => unknown) =>
                (...args: unknown[]) =>
                    fn(...args)
        ),
    }));

vi.mock('@/server/controllers/procedures', () => ({
    getProcedure: getProcedureMock,
    updateProcedure: updateProcedureMock,
    removeProcedure: removeProcedureMock,
}));

vi.mock('@/lib/withErrorHandling', () => ({
    withErrorHandling: withErrorHandlingMock,
}));

vi.mock('../auth', () => ({
    requireProceduresManage: vi.fn().mockResolvedValue({ allowed: true }),
}));

import { GET } from './route';

describe('GET /api/procedures/[slugOrId]', () => {
    afterEach(() => {
        vi.resetAllMocks();
    });

    it('forwards the request to the getProcedure controller', async () => {
        const payload = { success: true, data: { id: 1, name: 'Botox', slug: 'botox' } };
        getProcedureMock.mockResolvedValue(NextResponse.json(payload));

        const request = new NextRequest('http://localhost/api/procedures/botox');
        const response = await GET(request, { params: Promise.resolve({ slugOrId: 'botox' }) });
        const body = await response.json();

        expect(getProcedureMock).toHaveBeenCalledTimes(1);
        expect(body).toEqual(payload);
        expect(response.status).toBe(200);
    });

    it('includes mediaAssets in the response when include_media=true', async () => {
        const mediaAsset = {
            id: 10,
            procedureId: 1,
            mediaType: 'image',
            filename: 'hero.webp',
            url: '/media/hero.webp',
            mimeType: 'image/webp',
            sizeBytes: 204800,
            status: 'active',
            createdAt: '2026-01-01T00:00:00Z',
            updatedAt: '2026-01-01T00:00:00Z',
        };
        const payload = {
            success: true,
            data: { id: 1, name: 'Botox', slug: 'botox', mediaAssets: [mediaAsset] },
        };
        getProcedureMock.mockResolvedValue(NextResponse.json(payload));

        const request = new NextRequest(
            'http://localhost/api/procedures/botox?include_media=true'
        );
        const response = await GET(request, { params: Promise.resolve({ slugOrId: 'botox' }) });
        const body = await response.json();

        expect(getProcedureMock).toHaveBeenCalledTimes(1);
        expect(body.data).toHaveProperty('mediaAssets');
        expect(body.data.mediaAssets).toHaveLength(1);
        expect(body.data.mediaAssets[0]).toMatchObject({ id: 10, filename: 'hero.webp' });
    });

    it('does not include mediaAssets when include_media is absent', async () => {
        const payload = { success: true, data: { id: 1, name: 'Botox', slug: 'botox' } };
        getProcedureMock.mockResolvedValue(NextResponse.json(payload));

        const request = new NextRequest('http://localhost/api/procedures/botox');
        const response = await GET(request, { params: Promise.resolve({ slugOrId: 'botox' }) });
        const body = await response.json();

        expect(body.data).not.toHaveProperty('mediaAssets');
    });
});
