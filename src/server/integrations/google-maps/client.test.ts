import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchGoogleMapsStaticRouteImage, fetchGoogleMapsStreetViewImage } from './client';

function createJpegBytes(): Uint8Array {
    return Uint8Array.from([
        0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
    ]);
}

function createPngBytes(): Uint8Array {
    return Uint8Array.from([
        0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    ]);
}

describe('Google Maps image MIME detection', () => {
    const originalApiKey = process.env.GOOGLE_MAPS_API_KEY;

    beforeEach(() => {
        process.env.GOOGLE_MAPS_API_KEY = 'test-google-maps-key';
    });

    afterEach(() => {
        if (originalApiKey === undefined) {
            delete process.env.GOOGLE_MAPS_API_KEY;
        } else {
            process.env.GOOGLE_MAPS_API_KEY = originalApiKey;
        }

        vi.restoreAllMocks();
    });

    it('prefers JPEG bytes over an incorrect PNG header for static route images', async () => {
        vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
            new Response(Buffer.from(createJpegBytes()), {
                status: 200,
                headers: { 'content-type': 'image/png' },
            })
        );

        const result = await fetchGoogleMapsStaticRouteImage('Origin', 'Destination');

        expect(result.contentType).toBe('image/jpeg');
    });

    it('detects JPEG bytes when the street view response omits content-type', async () => {
        vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
            new Response(Buffer.from(createJpegBytes()), {
                status: 200,
            })
        );

        const result = await fetchGoogleMapsStreetViewImage('Szczecin, Poland');

        expect(result.contentType).toBe('image/jpeg');
    });

    it('preserves PNG content when the bytes and header agree', async () => {
        vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
            new Response(Buffer.from(createPngBytes()), {
                status: 200,
                headers: { 'content-type': 'image/png; charset=binary' },
            })
        );

        const result = await fetchGoogleMapsStaticRouteImage('Origin', 'Destination');

        expect(result.contentType).toBe('image/png');
    });
});
