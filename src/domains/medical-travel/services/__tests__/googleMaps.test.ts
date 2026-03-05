import { afterEach, describe, expect, it, vi } from 'vitest';
import {
    fetchMedicalTravelRouteEstimate,
    getStaticRouteImageUrl,
    getStreetViewImageUrl,
} from '../googleMaps';

describe('medical-travel googleMaps service', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('builds street view endpoint URL', () => {
        const url = getStreetViewImageUrl('Szczecin, Poland');

        expect(url).toBe('/api/medical-travel/maps/street-view?location=Szczecin%2C+Poland');
    });

    it('builds static route URL without polyline', () => {
        const url = getStaticRouteImageUrl('WAW airport', 'Szczecin, Poland');

        expect(url).toBe(
            '/api/medical-travel/maps/static-route?origin=WAW+airport&destination=Szczecin%2C+Poland'
        );
    });

    it('builds static route URL with polyline', () => {
        const url = getStaticRouteImageUrl('WAW airport', 'Szczecin, Poland', 'encodedPolyline123');

        expect(url).toBe(
            '/api/medical-travel/maps/static-route?origin=WAW+airport&destination=Szczecin%2C+Poland&polyline=encodedPolyline123'
        );
    });

    it('returns parsed route estimate on successful API response', async () => {
        const routeEstimate = {
            originAddress: 'Warsaw Chopin Airport, Poland',
            destinationAddress: 'Szczecin, Poland',
            distanceMeters: 650,
            distanceText: '650 m',
            baseDurationSeconds: 420,
            baseDurationText: '7 mins',
            bufferedDurationSeconds: 600,
            bufferedDurationText: '10 mins',
            safetyBufferMinutes: 3,
            mobilityProfile: 'limited-mobility' as const,
            directions: null,
        };

        const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
            ok: true,
            status: 200,
            json: async () => ({ success: true, data: routeEstimate }),
        } as Response);

        const result = await fetchMedicalTravelRouteEstimate(
            'WAW airport',
            'Szczecin, Poland',
            'limited-mobility'
        );

        expect(result).toEqual(routeEstimate);
        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(fetchMock.mock.calls[0]?.[0]).toBe(
            '/api/medical-travel/maps/route-estimate?origin=WAW+airport&destination=Szczecin%2C+Poland&mobility=limited-mobility'
        );
    });

    it('throws response error from API payload when request fails', async () => {
        vi.spyOn(globalThis, 'fetch').mockResolvedValue({
            ok: false,
            status: 503,
            json: async () => ({ success: false, error: 'Google Maps is not configured' }),
        } as Response);

        await expect(
            fetchMedicalTravelRouteEstimate('WAW airport', 'Szczecin, Poland', 'standard')
        ).rejects.toThrow('Google Maps is not configured');
    });
});
