import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/logger', () => ({
    log: {
        warn: vi.fn(),
        error: vi.fn(),
    },
}));

describe('Amadeus sandbox client', () => {
    const originalEnv = {
        AMADEUS_CLIENT_ID: process.env.AMADEUS_CLIENT_ID,
        AMADEUS_CLIENT_SECRET: process.env.AMADEUS_CLIENT_SECRET,
        AMADEUS_AUTH_BASE_URL: process.env.AMADEUS_AUTH_BASE_URL,
        AMADEUS_API_BASE_URL: process.env.AMADEUS_API_BASE_URL,
    };

    beforeEach(() => {
        vi.resetModules();
        vi.restoreAllMocks();
        delete process.env.AMADEUS_CLIENT_ID;
        delete process.env.AMADEUS_CLIENT_SECRET;
        delete process.env.AMADEUS_AUTH_BASE_URL;
        delete process.env.AMADEUS_API_BASE_URL;
    });

    afterEach(() => {
        process.env.AMADEUS_CLIENT_ID = originalEnv.AMADEUS_CLIENT_ID;
        process.env.AMADEUS_CLIENT_SECRET = originalEnv.AMADEUS_CLIENT_SECRET;
        process.env.AMADEUS_AUTH_BASE_URL = originalEnv.AMADEUS_AUTH_BASE_URL;
        process.env.AMADEUS_API_BASE_URL = originalEnv.AMADEUS_API_BASE_URL;
    });

    it('reports missing environment variables when credentials are absent', async () => {
        const { getAmadeusConfigurationStatus, isAmadeusConfigured } =
            await import('./sandboxClient');

        expect(isAmadeusConfigured()).toBe(false);
        expect(getAmadeusConfigurationStatus()).toEqual({
            configured: false,
            missingEnvironmentVariables: ['AMADEUS_CLIENT_ID', 'AMADEUS_CLIENT_SECRET'],
            authBaseUrl: 'https://test.api.amadeus.com',
            apiBaseUrl: 'https://test.api.amadeus.com',
        });
    });

    it('normalizes URLs and fetches sandbox flight offers', async () => {
        process.env.AMADEUS_CLIENT_ID = 'sandbox-client-id';
        process.env.AMADEUS_CLIENT_SECRET = 'sandbox-client-secret';
        process.env.AMADEUS_AUTH_BASE_URL = 'https://test.api.amadeus.com/';
        process.env.AMADEUS_API_BASE_URL = 'https://test.api.amadeus.com///';

        const fetchMock = vi
            .spyOn(globalThis, 'fetch')
            .mockResolvedValueOnce({
                ok: true,
                json: async () => ({
                    access_token: 'token-123',
                    token_type: 'Bearer',
                    expires_in: 1800,
                }),
            } as Response)
            .mockResolvedValueOnce({
                ok: true,
                json: async () => ({
                    data: [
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
                                            departure: {
                                                iataCode: 'LHR',
                                                at: '2026-04-12T10:00:00',
                                            },
                                            arrival: { iataCode: 'WAW', at: '2026-04-12T13:15:00' },
                                            duration: 'PT2H15M',
                                        },
                                    ],
                                },
                            ],
                            price: { currency: 'EUR', total: '799.00' },
                            validatingAirlineCodes: ['LH'],
                        },
                    ],
                }),
            } as Response);

        const { getAmadeusConfigurationStatus, searchAmadeusFlightOffers } =
            await import('./sandboxClient');

        const status = getAmadeusConfigurationStatus();
        expect(status.configured).toBe(true);
        expect(status.authBaseUrl).toBe('https://test.api.amadeus.com');
        expect(status.apiBaseUrl).toBe('https://test.api.amadeus.com');

        const offers = await searchAmadeusFlightOffers({
            originLocationCode: 'LHR',
            destinationLocationCode: 'WAW',
            departureDate: '2026-04-12',
            adults: 1,
            travelClass: 'BUSINESS',
            max: 3,
            requestId: 'req-123',
        });

        expect(fetchMock).toHaveBeenNthCalledWith(
            1,
            'https://test.api.amadeus.com/v1/security/oauth2/token',
            expect.objectContaining({
                method: 'POST',
            })
        );
        expect(fetchMock).toHaveBeenNthCalledWith(
            2,
            'https://test.api.amadeus.com/v2/shopping/flight-offers?originLocationCode=LHR&destinationLocationCode=WAW&departureDate=2026-04-12&adults=1&max=3&travelClass=BUSINESS',
            expect.objectContaining({
                method: 'GET',
                headers: expect.objectContaining({ Authorization: 'Bearer token-123' }),
            })
        );
        expect(offers).toHaveLength(1);
        expect(offers[0]?.id).toBe('offer-1');
    });
});
