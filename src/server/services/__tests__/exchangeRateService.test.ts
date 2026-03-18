import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { getExchangeRates } from '@/server/services/exchangeRateService';

// Types for testing
interface NbpRate {
    currency: string;
    code: string;
    mid: number;
}

interface NbpTableResponse {
    table: string;
    no: string;
    effectiveDate: string;
    rates: NbpRate[];
}

// Mock the logger
vi.mock('@/lib/logger', () => ({
    logger: {
        warn: vi.fn(),
        error: vi.fn(),
    },
}));

describe('getExchangeRates (NBP API)', () => {
    let fetchMock: ReturnType<typeof vi.fn>;

    beforeEach(() => {
        fetchMock = vi.fn();
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (globalThis as any).fetch = fetchMock;
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('fetches and converts EUR rate from NBP API', async () => {
        const mockNbpResponse: NbpTableResponse[] = [
            {
                table: 'A',
                no: '045/C/NBP/2024',
                effectiveDate: '2024-03-08',
                rates: [
                    { currency: 'euro', code: 'EUR', mid: 4.3521 },
                    { currency: 'dolar amerykański', code: 'USD', mid: 4.0521 },
                ],
            },
        ];

        fetchMock.mockResolvedValueOnce({
            ok: true,
            json: async () => mockNbpResponse,
        });

        const rates = await getExchangeRates();

        expect(rates.PLN).toBe(1);
        expect(rates.EUR).toBeCloseTo(1 / 4.3521, 4);
        expect(rates.USD).toBeCloseTo(1 / 4.0521, 4);
    });

    it('returns fallback rates when API returns non-OK status', async () => {
        fetchMock.mockResolvedValueOnce({
            ok: false,
            status: 429,
            statusText: 'Too Many Requests',
        });

        const rates = await getExchangeRates();

        // Should return fallback rates
        expect(rates.PLN).toBe(1);
        expect(typeof rates.EUR).toBe('number');
        expect(typeof rates.USD).toBe('number');
    });

    it('returns fallback rates when API response is invalid', async () => {
        fetchMock.mockResolvedValueOnce({
            ok: true,
            json: async () => [],
        });

        const rates = await getExchangeRates();

        expect(rates.PLN).toBe(1);
        expect(typeof rates.EUR).toBe('number');
    });

    it('returns fallback rates when fetch throws', async () => {
        fetchMock.mockRejectedValueOnce(new Error('Network error'));

        const rates = await getExchangeRates();

        expect(rates.PLN).toBe(1);
        expect(typeof rates.EUR).toBe('number');
    });

    it('handles missing currency in response', async () => {
        const mockNbpResponse: NbpTableResponse[] = [
            {
                table: 'A',
                no: '045/C/NBP/2024',
                effectiveDate: '2024-03-08',
                rates: [
                    { currency: 'euro', code: 'EUR', mid: 4.3521 },
                    // USD is missing
                ],
            },
        ];

        fetchMock.mockResolvedValueOnce({
            ok: true,
            json: async () => mockNbpResponse,
        });

        const rates = await getExchangeRates();

        expect(rates.EUR).toBeCloseTo(1 / 4.3521, 4);
        // USD should fallback to default
        expect(typeof rates.USD).toBe('number');
    });

    it('handles zero mid rate gracefully', async () => {
        const mockNbpResponse: NbpTableResponse[] = [
            {
                table: 'A',
                no: '045/C/NBP/2024',
                effectiveDate: '2024-03-08',
                rates: [
                    { currency: 'euro', code: 'EUR', mid: 0 }, // Invalid zero rate
                    { currency: 'dolar amerykański', code: 'USD', mid: 4.0521 },
                ],
            },
        ];

        fetchMock.mockResolvedValueOnce({
            ok: true,
            json: async () => mockNbpResponse,
        });

        const rates = await getExchangeRates();

        // Should fallback for EUR (zero rate)
        expect(typeof rates.EUR).toBe('number');
        expect(rates.USD).toBeCloseTo(1 / 4.0521, 4);
    });
});

describe('NBP API Integration', () => {
    let fetchMock: ReturnType<typeof vi.fn>;

    beforeEach(() => {
        fetchMock = vi.fn();
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (globalThis as any).fetch = fetchMock;
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('uses correct NBP API endpoint', async () => {
        const mockNbpResponse: NbpTableResponse[] = [
            {
                table: 'A',
                no: '045/C/NBP/2024',
                effectiveDate: '2024-03-08',
                rates: [
                    { currency: 'euro', code: 'EUR', mid: 4.3521 },
                    { currency: 'dolar amerykański', code: 'USD', mid: 4.0521 },
                ],
            },
        ];

        fetchMock.mockResolvedValueOnce({
            ok: true,
            json: async () => mockNbpResponse,
        });

        await getExchangeRates();

        expect(fetchMock).toHaveBeenCalledWith(
            'https://api.nbp.pl/api/exchangerates/tables/A?format=json',
            expect.objectContaining({
                next: expect.objectContaining({ revalidate: 3600 }),
            })
        );
    });

    it('includes correct Accept header', async () => {
        const mockNbpResponse: NbpTableResponse[] = [
            {
                table: 'A',
                no: '045/C/NBP/2024',
                effectiveDate: '2024-03-08',
                rates: [],
            },
        ];

        fetchMock.mockResolvedValueOnce({
            ok: true,
            json: async () => mockNbpResponse,
        });

        await getExchangeRates();

        expect(fetchMock).toHaveBeenCalledWith(
            expect.any(String),
            expect.objectContaining({
                headers: expect.objectContaining({
                    Accept: 'application/json',
                }),
            })
        );
    });
});
