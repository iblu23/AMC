import { beforeEach, describe, expect, it, vi } from 'vitest';

const {
    limitMock,
    orderByMock,
    whereMock,
    fromMock,
    selectMock,
    queryMock,
    logInfoMock,
    logWarnMock,
    logErrorMock,
    requireImagesManageMock,
    processUploadedImageMock,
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
        logInfoMock: vi.fn(),
        logWarnMock: vi.fn(),
        logErrorMock: vi.fn(),
        requireImagesManageMock: vi.fn(),
        processUploadedImageMock: vi.fn(),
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
        info: logInfoMock,
        warn: logWarnMock,
        error: logErrorMock,
    },
}));

vi.mock('../../auth', () => ({
    requireImagesManage: requireImagesManageMock,
}));

vi.mock('@/server/services/imageUploadProcessing', () => ({
    ImageUploadValidationError: class ImageUploadValidationError extends Error {},
    UnsupportedImageFormatError: class UnsupportedImageFormatError extends Error {},
    processUploadedImage: processUploadedImageMock,
}));

describe('GET /api/gallery-sections/[sectionKey]/photos', () => {
    beforeEach(() => {
        limitMock.mockReset();
        orderByMock.mockReset();
        whereMock.mockClear();
        fromMock.mockClear();
        selectMock.mockClear();
        queryMock.mockReset();
        logInfoMock.mockReset();
        logWarnMock.mockReset();
        logErrorMock.mockReset();
        requireImagesManageMock.mockReset();
        processUploadedImageMock.mockReset();

        requireImagesManageMock.mockResolvedValue({ allowed: true });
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
                    thumbnail_url: '/images/doctor-thumb.webp',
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

describe('POST /api/gallery-sections/[sectionKey]/photos', () => {
    beforeEach(() => {
        limitMock.mockReset();
        orderByMock.mockReset();
        whereMock.mockClear();
        fromMock.mockClear();
        selectMock.mockClear();
        queryMock.mockReset();
        logInfoMock.mockReset();
        logWarnMock.mockReset();
        logErrorMock.mockReset();
        requireImagesManageMock.mockReset();
        processUploadedImageMock.mockReset();

        requireImagesManageMock.mockResolvedValue({ allowed: true });
    });

    it('falls back to a legacy insert when filename metadata columns are missing', async () => {
        limitMock.mockResolvedValueOnce([{ sectionKey: 'home_team' }]);
        const maxOrderWhereMock = vi.fn().mockResolvedValue([{ maxOrder: 2 }]);
        fromMock
            .mockImplementationOnce(() => ({ where: whereMock }))
            .mockImplementationOnce(() => ({ where: maxOrderWhereMock }));
        whereMock.mockImplementationOnce(() => ({ limit: limitMock, orderBy: orderByMock }));

        processUploadedImageMock.mockResolvedValue({
            filename: 'doctor-optimized.webp',
            originalUrl: '/images/doctor-original.jpg',
            webpUrl: '/images/doctor-optimized.webp',
            avifUrl: '/images/doctor-optimized.avif',
            thumbnailUrl: '/images/doctor-thumb.webp',
            storageFolder: 'gallery/home_team',
            size: 120000,
            mimeType: 'image/webp',
            width: 1200,
            height: 800,
        });

        queryMock
            .mockRejectedValueOnce(
                Object.assign(new Error('column "filename" does not exist'), { code: '42703' })
            )
            .mockResolvedValueOnce({
                rows: [
                    {
                        id: 17,
                        section_key: 'home_team',
                        url: '/images/doctor-optimized.webp',
                        thumbnail_url: '/images/doctor-thumb.webp',
                        alt_text: 'Doctor portrait',
                        order_index: 3,
                        size: 120000,
                        mime_type: 'image/webp',
                        width: 1200,
                        height: 800,
                        created_at: '2026-03-22T00:00:00.000Z',
                    },
                ],
            });

        const { POST } = await import('./route');

        const formData = new FormData();
        formData.append('images', new File(['image-bytes'], 'doctor.jpg', { type: 'image/jpeg' }));
        formData.append('alt_text', 'Doctor portrait');
        const request = {
            headers: new Headers(),
            formData: vi.fn().mockResolvedValue(formData),
        } as unknown as Request;

        const response = await POST(request as never, {
            params: Promise.resolve({ sectionKey: 'home_team' }),
        });

        const json = await response.json();

        expect(response.status).toBe(200);
        expect(json.success).toBe(true);
        expect(json.data).toHaveLength(1);
        expect(json.data[0]).toMatchObject({
            id: 17,
            section_key: 'home_team',
            filename: 'doctor-optimized.webp',
            original_name: 'doctor.jpg',
            order_index: 3,
            thumbnail_url: '/images/doctor-thumb.webp',
            webp_url: '/images/doctor-optimized.webp',
            avif_url: '/images/doctor-optimized.avif',
            storage_folder: 'gallery/home_team',
        });
        expect(queryMock).toHaveBeenCalledTimes(2);
        expect(logWarnMock).toHaveBeenCalledWith(
            'Gallery photo insert falling back to legacy schema compatibility mode',
            expect.objectContaining({
                route: '/api/gallery-sections/[sectionKey]/photos',
                sectionKey: 'home_team',
            })
        );
        expect(maxOrderWhereMock).toHaveBeenCalledTimes(1);
        expect(logErrorMock).not.toHaveBeenCalled();
    });
});
