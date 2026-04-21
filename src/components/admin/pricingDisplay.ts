import type { ExchangeRatesSnapshot } from '@/services/adminApi';
import { formatCurrencyValue } from '@/lib/currency';
import { convertFromPlnWithSettings } from '@/lib/exchangeRateConversion';

type SupportedForeignCurrency = 'EUR' | 'USD';

export function convertFromPlnForDisplay(
    amountPln: number,
    currency: SupportedForeignCurrency,
    rates: ExchangeRatesSnapshot
): number | null {
    return convertFromPlnWithSettings(amountPln, currency, rates);
}

export function buildDisplayPriceText(
    pricePln: number,
    ratesSnapshot: ExchangeRatesSnapshot | null
): string {
    if (!Number.isFinite(pricePln) || pricePln <= 0) {
        return '';
    }

    const parts: string[] = [formatCurrencyValue(pricePln, 'PLN')];

    if (!ratesSnapshot) {
        return parts.join(' • ');
    }

    const eurPrice = convertFromPlnForDisplay(pricePln, 'EUR', ratesSnapshot);
    if (eurPrice != null) {
        parts.push(formatCurrencyValue(eurPrice, 'EUR'));
    }

    const usdPrice = convertFromPlnForDisplay(pricePln, 'USD', ratesSnapshot);
    if (usdPrice != null) {
        parts.push(formatCurrencyValue(usdPrice, 'USD'));
    }

    return parts.join(' • ');
}
