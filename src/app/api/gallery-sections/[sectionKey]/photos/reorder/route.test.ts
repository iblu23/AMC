import { beforeEach, describe, expect, it, vi } from 'vitest';

const queryMock = vi.fn();
const requireImagesManageMock = vi.fn();

vi.mock('@/db/drizzle', () => ({
    query: queryMock,
    success: (data: unknown) => Response.json({ success: true, data }),
    error: (message: string, status = 400) =>
        Response.json({ success: false, error: message }, { status }),
}));

vi.mock('@/app/api/gallery-sections/auth', () => ({
    requireImagesManage: requireImagesManageMock,
}));

vi.mock('@/lib/logger', () => ({
    log: {
        error: vi.fn(),
    },
}));

describe('gallery section reorder route', () => {
    beforeEach(() => {
        queryMock.mockReset();
        requireImagesManageMock.mockReset();
        requireImagesManageMock.mockResolvedValue({ allowed: true });
    });

    it('returns 400 for non-array photo_ids', async () => {
        const { PATCH } = await import('./route');

        const request = new Request(
            'http://localhost/api/gallery-sections/home_team/photos/reorder',
            {
                method: 'PATCH',
                body: JSON.stringify({ photo_ids: 'bad' }),
                headers: { 'Content-Type': 'application/json' },
            }
        );

        const response = await PATCH(request as never, {
            params: Promise.resolve({ sectionKey: 'home_team' }),
        });

        const json = await response.json();
        expect(response.status).toBe(400);
        expect(json.success).toBe(false);
        expect(json.error).toContain('photo_ids must be an array');
        expect(queryMock).not.toHaveBeenCalled();
    });

    it('reorders photos transactionally for valid payload', async () => {
        const { PATCH } = await import('./route');

        queryMock
            .mockResolvedValueOnce({ rows: [{ section_key: 'home_team' }] })
            .mockResolvedValueOnce({ rows: [{ id: 11 }, { id: 12 }, { id: 13 }] })
            .mockResolvedValueOnce({ rows: [] }) // BEGIN
            .mockResolvedValueOnce({ rows: [] }) // UPDATE
            .mockResolvedValueOnce({ rows: [] }) // COMMIT
            .mockResolvedValueOnce({
                rows: [
                    { id: 13, order_index: 0 },
                    { id: 12, order_index: 1 },
                    { id: 11, order_index: 2 },
                ],
            });

        const request = new Request(
            'http://localhost/api/gallery-sections/home_team/photos/reorder',
            {
                method: 'PATCH',
                body: JSON.stringify({ photo_ids: [13, 12, 11] }),
                headers: { 'Content-Type': 'application/json' },
            }
        );

        const response = await PATCH(request as never, {
            params: Promise.resolve({ sectionKey: 'home_team' }),
        });

        const json = await response.json();
        expect(response.status).toBe(200);
        expect(json.success).toBe(true);
        expect(json.data).toHaveLength(3);
        expect(queryMock).toHaveBeenNthCalledWith(3, 'BEGIN');
        expect(queryMock).toHaveBeenNthCalledWith(5, 'COMMIT');
        expect(queryMock).toHaveBeenCalledWith(
            expect.stringContaining('unnest($1::int[]) WITH ORDINALITY'),
            [[13, 12, 11], 'home_team']
        );
    });
});
