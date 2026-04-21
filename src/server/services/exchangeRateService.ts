import { log } from '@/lib/logger';
import type { ExchangeRatesMap } from '@/lib/currency';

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

// Fallback rates if the NBP API is completely down (multipliers for PLN)
const FALLBACK_RATES: ExchangeRatesMap = {
    PLN: 1,
    EUR: 1 / 4.35, // Approximate historical value: 1 / 4.35
    USD: 1 / 4.05, // Approximate historical value: 1 / 4.05
};

/**
 * Fetches the latest exchange rates from the NBP API (Table A - average rates).
 * The results are cached for 1 hour by Next.js data cache.
 */
export async function getExchangeRates(): Promise<ExchangeRatesMap> {
    try {
        const response = await fetch('https://api.nbp.pl/api/exchangerates/tables/A?format=json', {
            // Cache for 1 hour (3600 seconds)
            next: { revalidate: 3600 },
            headers: {
                Accept: 'application/json',
            },
        });

        if (!response.ok) {
            log.warn(`Failed to fetch NBP rates: ${response.status} ${response.statusText}`);
            return FALLBACK_RATES;
        }

        const data: NbpTableResponse[] = await response.json();

        if (!data || data.length === 0 || !data[0].rates) {
            log.warn('Invalid NBP API response format');
            return FALLBACK_RATES;
        }

        const ratesList = data[0].rates;

        const eurRate = ratesList.find((r) => r.code === 'EUR');
        const usdRate = ratesList.find((r) => r.code === 'USD');

        // NBP provides the value in PLN for 1 unit of foreign currency.
        // E.g., 1 EUR = 4.35 PLN. So EUR: 4.35, USD: 4.05
        // Wait, the existing `convertPlnAmount` does: `amountPln * rate`.
        // If EUR is 4.35 PLN, then to convert 100 PLN to EUR, it should be 100 / 4.35 = 22.98 EUR.
        // Let's check `convertPlnAmount` implementation to see what "rate" means there.
        // In currency.test.ts: `rates = { PLN: 1, EUR: 0.23, USD: 0.25 }; convertPlnAmount(100, 'EUR', rates) === 23`
        // So the rate map contains the multiplier applied to PLN.
        // It means rate = 1 / NBP_mid

        const eurMultiplier = eurRate && eurRate.mid > 0 ? 1 / eurRate.mid : FALLBACK_RATES.EUR;
        const usdMultiplier = usdRate && usdRate.mid > 0 ? 1 / usdRate.mid : FALLBACK_RATES.USD;

        return {
            PLN: 1,
            EUR: eurMultiplier ?? FALLBACK_RATES.EUR,
            USD: usdMultiplier ?? FALLBACK_RATES.USD,
        };
    } catch (error) {
        log.error('Error fetching exchange rates from NBP', { error });
        return FALLBACK_RATES;
    }
}
