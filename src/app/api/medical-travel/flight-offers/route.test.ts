import { describe, expect, it, beforeEach, vi } from 'vitest';
import { NextRequest } from 'next/server';

const getAmadeusConfigurationStatusMock = vi.fn();
const searchAmadeusFlightOffersMock = vi.fn();
const checkRateLimitMock = vi.fn();
const getClientIpMock = vi.fn();

vi.mock('@/server/integrations/amadeus/sandboxClient', () => ({
    getAmadeusConfigurationStatus: getAmadeusConfigurationStatusMock,
    searchAmadeusFlightOffers: searchAmadeusFlightOffersMock,
}));

vi.mock('@/server/utils/rateLimit', () => ({
    checkRateLimit: checkRateLimitMock,
    getClientIp: getClientIpMock,
}));

vi.mock('@/lib/logger', () => ({
    log: {
        error: vi.fn(),
        warn: vi.fn(),
    },
}));

describe('medical travel flight offers route', () => {
    beforeEach(() => {
        vi.resetModules();
        vi.clearAllMocks();
        getClientIpMock.mockReturnValue('127.0.0.1');
        checkRateLimitMock.mockReturnValue({
            allowed: true,
            retryAfterSeconds: 60,
            remaining: 29,
        });
        getAmadeusConfigurationStatusMock.mockReturnValue({
            configured: true,
            missingEnvironmentVariables: [],
            authBaseUrl: 'https://test.api.amadeus.com',
            apiBaseUrl: 'https://test.api.amadeus.com',
        });
    });

    it('returns configuration details when sandbox credentials are missing', async () => {
        getAmadeusConfigurationStatusMock.mockReturnValue({
            configured: false,
            missingEnvironmentVariables: ['AMADEUS_CLIENT_ID', 'AMADEUS_CLIENT_SECRET'],
            authBaseUrl: 'https://test.api.amadeus.com',
            apiBaseUrl: 'https://test.api.amadeus.com',
        });

        const { GET } = await import('./route');
        const request = new NextRequest(
            'http://localhost/api/medical-travel/flight-offers?originLocationCode=LHR&destinationLocationCode=WAW&departureDate=2026-04-12'
        );

        const response = await GET(request, undefined as never);
        const json = await response.json();

        expect(response.status).toBe(503);
        expect(json.success).toBe(false);
        expect(json.missingEnvironmentVariables).toEqual([
            'AMADEUS_CLIENT_ID',
            'AMADEUS_CLIENT_SECRET',
        ]);
        expect(searchAmadeusFlightOffersMock).not.toHaveBeenCalled();
    });

    it('validates the query before calling the sandbox client', async () => {
        const { GET } = await import('./route');
        const request = new NextRequest(
            'http://localhost/api/medical-travel/flight-offers?originLocationCode=LONG&destinationLocationCode=WAW&departureDate=bad-date'
        );

        const response = await GET(request, undefined as never);
        const json = await response.json();

        expect(response.status).toBe(400);
        expect(json.success).toBe(false);
        expect(json.error).toBe('Invalid flight search query');
        expect(searchAmadeusFlightOffersMock).not.toHaveBeenCalled();
    });

    it('returns flight offers from the sandbox client for valid requests', async () => {
        searchAmadeusFlightOffersMock.mockResolvedValue([
            {
                id: 'offer-1',
                source: 'GDS',
                oneWay: false,
                bookableSeats: 2,
                itineraries: [
                    {
                        duration: 'PT2H15M',
                        segments: [
                            {
                                carrierCode: 'LH',
                                number: '1347',
                                departure: { iataCode: 'LHR', at: '2026-04-12T10:00:00' },
                                arrival: { iataCode: 'WAW', at: '2026-04-12T13:15:00' },
                                duration: 'PT2H15M',
                            },
                        ],
                    },
                ],
                price: { currency: 'EUR', total: '799.00' },
                validatingAirlineCodes: ['LH'],
            },
        ]);

        const { GET } = await import('./route');
        const request = new NextRequest(
            'http://localhost/api/medical-travel/flight-offers?originLocationCode=lhr&destinationLocationCode=waw&departureDate=2026-04-12&adults=1&travelClass=BUSINESS&max=4',
            {
                headers: {
                    'x-request-id': 'req-789',
                },
            }
        );

        const response = await GET(request, undefined as never);
        const json = await response.json();

        expect(response.status).toBe(200);
        expect(json.success).toBe(true);
        expect(json.data).toHaveLength(1);
        expect(searchAmadeusFlightOffersMock).toHaveBeenCalledWith({
            originLocationCode: 'LHR',
            destinationLocationCode: 'WAW',
            departureDate: '2026-04-12',
            adults: 1,
            travelClass: 'BUSINESS',
            max: 4,
            nonStop: undefined,
            returnDate: undefined,
            requestId: 'req-789',
        });
    });
});
