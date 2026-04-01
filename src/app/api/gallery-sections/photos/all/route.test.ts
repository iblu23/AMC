import { beforeEach, describe, expect, it, vi } from 'vitest';

const { queryMock, logInfoMock, logWarnMock, logErrorMock } = vi.hoisted(() => ({
    queryMock: vi.fn(),
    logInfoMock: vi.fn(),
    logWarnMock: vi.fn(),
    logErrorMock: vi.fn(),
}));

vi.mock('@/db/drizzle', () => ({
    query: queryMock,
    success: (data: unknown) => Response.json({ success: true, data }),
    error: (message: string, status = 400) =>
        Response.json({ success: false, error: message }, { status }),
}));

vi.mock('@/lib/logger', () => ({
    log: {
        info: logInfoMock,
        warn: logWarnMock,
        error: logErrorMock,
    },
}));

describe('GET /api/gallery-sections/photos/all', () => {
    beforeEach(() => {
        queryMock.mockReset();
        logInfoMock.mockReset();
        logWarnMock.mockReset();
        logErrorMock.mockReset();
    });

    it('returns gallery photos filtered by section keys', async () => {
        queryMock.mockResolvedValue({
            rows: [
                {
                    id: 7,
                    section_key: 'home_team',
                    filename: 'doctor.webp',
                    original_name: 'doctor.jpg',
                    url: '/images/doctor.webp',
                    thumbnail_url: '/images/doctor-thumb.webp',
                    alt_text: 'Doctor',
                    order_index: 0,
                    original_url: '/images/doctor.jpg',
                    webp_url: '/images/doctor.webp',
                    avif_url: null,
                    storage_folder: 'gallery',
                    size: 120000,
                    mime_type: 'image/webp',
                    width: 1200,
                    height: 800,
                    created_at: '2026-03-22T00:00:00.000Z',
                },
            ],
        });

        const { GET } = await import('./route');

        const response = await GET(
            new Request(
                'http://localhost/api/gallery-sections/photos/all?sections=home_team,home_featured'
            )
        );

        const json = await response.json();
        expect(response.status).toBe(200);
        expect(json.success).toBe(true);
        expect(json.data).toHaveLength(1);
        expect(json.data[0].thumbnail_url).toBe('/images/doctor-thumb.webp');
        expect(queryMock).toHaveBeenCalledTimes(1);
        expect(queryMock).toHaveBeenCalledWith(
            expect.stringContaining('FROM gallery_section_photos'),
            [['home_team', 'home_featured']]
        );
    });

    it('returns empty array on schema compatibility errors', async () => {
        queryMock.mockRejectedValue(
            Object.assign(new Error('column gsp.filename does not exist'), { code: '42703' })
        );

        const { GET } = await import('./route');

        const response = await GET(new Request('http://localhost/api/gallery-sections/photos/all'));

        const json = await response.json();
        expect(response.status).toBe(200);
        expect(json.success).toBe(true);
        expect(json.data).toEqual([]);
        expect(logWarnMock).toHaveBeenCalledTimes(1);
        expect(logErrorMock).not.toHaveBeenCalled();
    });
});
