import { getFixedExchangeRatesSnapshot } from '@/lib/fixedExchangeRates';

export type ExchangeRateRoundingMode = 'HALF_UP' | 'UP' | 'DOWN';

export interface ExchangeRateDisplaySetting {
    marginBps: number;
    roundingMode: ExchangeRateRoundingMode;
    roundingIncrement: number;
    isActive: boolean;
}

export interface ExchangeRateDisplaySettingInput {
    marginBps: number;
    roundingMode: ExchangeRateRoundingMode;
    roundingIncrement: number;
}

export interface ExchangeRateSettingsSnapshot {
    baseCurrency: 'PLN';
    settings: {
        EUR: ExchangeRateDisplaySetting;
        USD: ExchangeRateDisplaySetting;
    };
    updatedAt: string | null;
}

const DEFAULT_SETTING: ExchangeRateDisplaySetting = {
    marginBps: 0,
    roundingMode: 'HALF_UP',
    roundingIncrement: 0.01,
    isActive: true,
};

/**
 * Get exchange rate settings - returns fixed settings
 */
export async function getExchangeRateSettings(): Promise<ExchangeRateSettingsSnapshot> {
    const rates = getFixedExchangeRatesSnapshot();

    return {
        baseCurrency: 'PLN',
        settings: {
            EUR: {
                ...DEFAULT_SETTING,
                marginBps: rates.settings.EUR?.marginBps ?? 0,
                roundingMode: rates.settings.EUR?.roundingMode ?? 'HALF_UP',
                roundingIncrement: rates.settings.EUR?.roundingIncrement ?? 0.01,
            },
            USD: {
                ...DEFAULT_SETTING,
                marginBps: rates.settings.USD?.marginBps ?? 0,
                roundingMode: rates.settings.USD?.roundingMode ?? 'HALF_UP',
                roundingIncrement: rates.settings.USD?.roundingIncrement ?? 0.01,
            },
        },
        updatedAt: rates.fetchedAt,
    };
}

/**
 * Update exchange rate settings - no-op, returns current settings
 * Exchange rates are now fixed and cannot be modified
 */
export async function updateExchangeRateSettings(_input: {
    eur: ExchangeRateDisplaySettingInput;
    usd: ExchangeRateDisplaySettingInput;
    updatedBy?: number | null;
    source?: string;
    reason?: string;
}): Promise<ExchangeRateSettingsSnapshot> {
    // Settings are now fixed - return current settings
    return getExchangeRateSettings();
}
