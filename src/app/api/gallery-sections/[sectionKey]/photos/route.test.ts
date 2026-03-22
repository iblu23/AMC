import { beforeEach, describe, expect, it, vi } from 'vitest';

const {
    limitMock,
    orderByMock,
    whereMock,
    fromMock,
    selectMock,
    queryMock,
    logWarnMock,
    logErrorMock,
} = vi.hoisted(() => {
    const limitMock = vi.fn();
    const orderByMock = vi.fn();
    const whereMock = vi.fn(() => ({
        limit: limitMock,
        orderBy: orderByMock,
    }));
    const fromMock = vi.fn(() => ({ where: whereMock }));
    const selectMock = vi.fn(() => ({ from: fromMock }));

    return {
        limitMock,
        orderByMock,
        whereMock,
        fromMock,
        selectMock,
        queryMock: vi.fn(),
        logWarnMock: vi.fn(),
        logErrorMock: vi.fn(),
    };
});

vi.mock('@/db/drizzle', () => ({
    db: {
        select: selectMock,
    },
    query: queryMock,
    success: (data: unknown) => Response.json({ success: true, data }),
    error: (message: string, status = 400) =>
        Response.json({ success: false, error: message }, { status }),
}));

vi.mock('@/lib/logger', () => ({
    log: {
        warn: logWarnMock,
        error: logErrorMock,
    },
}));

vi.mock('@/app/api/gallery-sections/auth', () => ({
    requireImagesManage: vi.fn(),
}));

describe('GET /api/gallery-sections/[sectionKey]/photos', () => {
    beforeEach(() => {
        limitMock.mockReset();
        orderByMock.mockReset();
        whereMock.mockClear();
        fromMock.mockClear();
        selectMock.mockClear();
        queryMock.mockReset();
        logWarnMock.mockReset();
        logErrorMock.mockReset();
    });

    it('falls back to legacy query when schema is missing newer columns', async () => {
        limitMock.mockResolvedValueOnce([{ sectionKey: 'home_team' }]);
        orderByMock.mockRejectedValueOnce(
            Object.assign(new Error('column "filename" does not exist'), { code: '42703' })
        );

        queryMock.mockResolvedValueOnce({
            rows: [
                {
                    id: 17,
                    section_key: 'home_team',
                    filename: 'doctor.jpg',
                    original_name: 'doctor.jpg',
                    url: '/images/doctor.jpg',
                    alt_text: 'Doctor portrait',
                    order_index: 0,
                    original_url: '/images/doctor.jpg',
                    webp_url: '/images/doctor.webp',
                    avif_url: null,
                    storage_folder: 'gallery',
                    size: 120000,
                    mime_type: 'image/jpeg',
                    width: 1200,
                    height: 800,
                    created_at: '2026-03-22T00:00:00.000Z',
                },
            ],
        });

        const { GET } = await import('./route');

        const response = await GET(
            new Request('http://localhost/api/gallery-sections/home_team/photos') as never,
            {
                params: Promise.resolve({ sectionKey: 'home_team' }),
            }
        );

        const json = await response.json();
        expect(response.status).toBe(200);
        expect(json.success).toBe(true);
        expect(json.data).toHaveLength(1);
        expect(json.data[0]).toMatchObject({
            section_key: 'home_team',
            filename: 'doctor.jpg',
            order_index: 0,
        });
        expect(queryMock).toHaveBeenCalledTimes(1);
        expect(logWarnMock).toHaveBeenCalledTimes(1);
        expect(logErrorMock).not.toHaveBeenCalled();
    });

    it('returns an empty list when the section lookup hits a legacy schema mismatch after fallback', async () => {
        orderByMock.mockRejectedValueOnce(
            Object.assign(new Error('column "filename" does not exist'), { code: '42703' })
        );

        queryMock.mockResolvedValueOnce({
            rows: [],
        });

        limitMock.mockRejectedValueOnce(
            Object.assign(new Error('relation "gallery_sections" does not exist'), {
                code: '42P01',
            })
        );

        const { GET } = await import('./route');

        const response = await GET(
            new Request('http://localhost/api/gallery-sections/home_featured/photos') as never,
            {
                params: Promise.resolve({ sectionKey: 'home_featured' }),
            }
        );

        const json = await response.json();
        expect(response.status).toBe(200);
        expect(json).toEqual({ success: true, data: [] });
        expect(queryMock).toHaveBeenCalledTimes(1);
        expect(logWarnMock).toHaveBeenCalledTimes(2);
        expect(logErrorMock).not.toHaveBeenCalled();
    });
});
