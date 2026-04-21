/**
 * ISO 4217 3-letter currency code.
 * Common values listed for autocomplete; any valid 3-letter code is accepted.
 */
export type DisplayCurrency =
    | 'PLN'
    | 'EUR'
    | 'USD'
    | 'GBP'
    | 'CHF'
    | 'CZK'
    | 'SEK'
    | 'NOK'
    | 'DKK'
    | 'JPY'
    | 'CAD'
    | 'AUD'
    | 'HUF'
    | 'TRY'
    | 'RON'
    | 'BGN'
    | 'ISK'
    | 'BRL'
    | 'MXN'
    | 'SGD'
    | 'HKD'
    | 'NZD'
    | 'KRW'
    | 'CNY'
    | 'INR'
    | 'ZAR'
    | 'ILS'
    | 'THB'
    | 'UAH'
    | 'CLP'
    | 'PHP'
    | 'MYR'
    | 'IDR'
    | (string & Record<never, never>);

/** Currencies supported for server-side exchange-rate management (all NBP Table A currencies) */
export type ServerExchangeRateCurrency =
    | 'EUR'
    | 'USD'
    | 'GBP'
    | 'CHF'
    | 'CZK'
    | 'SEK'
    | 'NOK'
    | 'DKK'
    | 'JPY'
    | 'CAD'
    | 'AUD'
    | 'HUF'
    | 'TRY'
    | 'RON'
    | 'BGN'
    | 'ISK'
    | 'BRL'
    | 'MXN'
    | 'SGD'
    | 'HKD'
    | 'NZD'
    | 'KRW'
    | 'CNY'
    | 'INR'
    | 'ZAR'
    | 'ILS'
    | 'THB'
    | 'UAH'
    | 'CLP'
    | 'PHP'
    | 'MYR'
    | 'IDR';

export const SERVER_EXCHANGE_RATE_CURRENCY_CODES = [
    'EUR',
    'USD',
    'GBP',
    'CHF',
    'CZK',
    'SEK',
    'NOK',
    'DKK',
    'JPY',
    'CAD',
    'AUD',
    'HUF',
    'TRY',
    'RON',
    'BGN',
    'ISK',
    'BRL',
    'MXN',
    'SGD',
    'HKD',
    'NZD',
    'KRW',
    'CNY',
    'INR',
    'ZAR',
    'ILS',
    'THB',
    'UAH',
    'CLP',
    'PHP',
    'MYR',
    'IDR',
] as const satisfies ReadonlyArray<ServerExchangeRateCurrency>;

export type ProcedurePriceCurrency = 'PLN' | ServerExchangeRateCurrency;

export const PROCEDURE_PRICE_CURRENCY_CODES = [
    'PLN',
    ...SERVER_EXCHANGE_RATE_CURRENCY_CODES,
] as const satisfies ReadonlyArray<ProcedurePriceCurrency>;

export type ExchangeRatesMap = {
    PLN: number;
    EUR: number | null;
    USD: number | null;
    [code: string]: number | null;
};

const CURRENCY_LOCALE: Record<string, string> = {
    PLN: 'pl-PL',
    EUR: 'de-DE',
    USD: 'en-US',
    GBP: 'en-GB',
    CHF: 'de-CH',
    CZK: 'cs-CZ',
    SEK: 'sv-SE',
    NOK: 'nb-NO',
    DKK: 'da-DK',
    JPY: 'ja-JP',
    CAD: 'en-CA',
    AUD: 'en-AU',
    HUF: 'hu-HU',
    TRY: 'tr-TR',
    RON: 'ro-RO',
    BGN: 'bg-BG',
    ISK: 'is-IS',
    BRL: 'pt-BR',
    MXN: 'es-MX',
    SGD: 'en-SG',
    HKD: 'zh-HK',
    NZD: 'en-NZ',
    KRW: 'ko-KR',
    CNY: 'zh-CN',
    INR: 'hi-IN',
    ZAR: 'en-ZA',
    ILS: 'he-IL',
    THB: 'th-TH',
    UAH: 'uk-UA',
    CLP: 'es-CL',
    PHP: 'fil-PH',
    MYR: 'ms-MY',
    IDR: 'id-ID',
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

/**
 * Validates and normalises an arbitrary string to a DisplayCurrency.
 * Accepts any ISO 4217 3-letter alphabetic code (e.g. PLN, GBP, CHF…).
 */
export function normalizeDisplayCurrency(value: string | null | undefined): DisplayCurrency | null {
    if (!value) return null;
    const normalized = value.trim().toUpperCase();
    if (normalized.length === 3 && /^[A-Z]{3}$/.test(normalized)) {
        return normalized as DisplayCurrency;
    }
    return null;
}

export function parseProcedurePriceCurrency(
    value: string | null | undefined
): ProcedurePriceCurrency | null {
    const normalized = normalizeDisplayCurrency(value);
    if (!normalized) {
        return null;
    }

    return PROCEDURE_PRICE_CURRENCY_CODES.includes(normalized as ProcedurePriceCurrency)
        ? (normalized as ProcedurePriceCurrency)
        : null;
}

export function formatCurrencyValue(
    amount: number,
    currency: DisplayCurrency,
    locale?: string
): string {
    const effectiveLocale = locale ?? CURRENCY_LOCALE[currency] ?? 'en-US';
    try {
        return new Intl.NumberFormat(effectiveLocale, {
            style: 'currency',
            currency,
            minimumFractionDigits: 0,
            maximumFractionDigits: 2,
        }).format(amount);
    } catch {
        // Fallback for truly unknown currency codes
        return `${amount.toFixed(2)} ${currency}`;
    }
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
