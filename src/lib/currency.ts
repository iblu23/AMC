export type DisplayCurrency = 'PLN' | 'EUR' | 'USD';

export type ExchangeRatesMap = {
    PLN: number;
    EUR: number | null;
    USD: number | null;
};

const CURRENCY_LOCALE: Record<DisplayCurrency, string> = {
    PLN: 'pl-PL',
    EUR: 'de-DE',
    USD: 'en-US',
};

const EURO_REGION_CODES = new Set([
    'AT',
    'BE',
    'CY',
    'DE',
    'EE',
    'ES',
    'FI',
    'FR',
    'GR',
    'HR',
    'IE',
    'IT',
    'LT',
    'LU',
    'LV',
    'MT',
    'NL',
    'PT',
    'SI',
    'SK',
]);

const EURO_LANGUAGE_PREFIXES = new Set(['de', 'fr', 'es', 'it', 'nl', 'pt', 'el', 'fi']);

export function normalizeDisplayCurrency(value: string | null | undefined): DisplayCurrency | null {
    if (!value) return null;
    const normalized = value.trim().toUpperCase();
    if (normalized === 'PLN' || normalized === 'EUR' || normalized === 'USD') {
        return normalized;
    }
    return null;
}

export function formatCurrencyValue(
    amount: number,
    currency: DisplayCurrency,
    locale?: string
): string {
    return new Intl.NumberFormat(locale ?? CURRENCY_LOCALE[currency], {
        style: 'currency',
        currency,
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    }).format(amount);
}

export function convertPlnAmount(
    amountPln: number,
    currency: DisplayCurrency,
    rates: ExchangeRatesMap
): number | null {
    if (currency === 'PLN') return amountPln;
    const rate = rates[currency];
    if (typeof rate !== 'number' || !Number.isFinite(rate) || rate <= 0) {
        return null;
    }
    return amountPln * rate;
}

export function resolveCurrencyFromGeo(input: {
    locale?: string | null;
    region?: string | null;
    timeZone?: string | null;
}): DisplayCurrency {
    const locale = (input.locale ?? '').toLowerCase();
    const region = (input.region ?? '').toUpperCase();
    const timeZone = input.timeZone ?? '';

    if (region === 'PL') return 'PLN';
    if (region === 'US') return 'USD';
    if (EURO_REGION_CODES.has(region)) return 'EUR';

    if (timeZone.startsWith('Europe/Warsaw')) return 'PLN';
    if (timeZone.startsWith('Europe/')) return 'EUR';
    if (timeZone.startsWith('America/')) return 'USD';

    const language = locale.split('-')[0];
    if (language === 'pl') return 'PLN';
    if (locale.startsWith('en-us')) return 'USD';
    if (EURO_LANGUAGE_PREFIXES.has(language)) return 'EUR';

    return 'EUR';
}

export function detectPreferredCurrencyFromBrowser(): DisplayCurrency {
    if (typeof window === 'undefined') return 'PLN';

    const locale = window.navigator.language;
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

    let region: string | null = null;
    try {
        region = new Intl.Locale(locale).region ?? null;
    } catch {
        region = null;
    }

    return resolveCurrencyFromGeo({ locale, region, timeZone });
}
