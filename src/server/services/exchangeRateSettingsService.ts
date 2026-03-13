import {
    insertExchangeRateAuditLog,
    listExchangeRateSettings,
    upsertExchangeRateSetting,
    type ExchangeRateRoundingMode,
    type ExchangeRateSettingRow,
} from '@/server/repositories/exchangeRateSettings.repository';
import { listExchangeRates } from '@/server/repositories/exchangeRates.repository';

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

function isPgSchemaCompatibilityError(error: unknown): boolean {
    if (!error || typeof error !== 'object') return false;
    const code = 'code' in error ? String((error as { code?: unknown }).code ?? '') : '';
    return code === '42P01' || code === '42703';
}

function toSetting(row: ExchangeRateSettingRow | undefined): ExchangeRateDisplaySetting {
    if (!row) return { ...DEFAULT_SETTING };

    return {
        marginBps: row.margin_bps,
        roundingMode: row.rounding_mode,
        roundingIncrement: row.rounding_increment,
        isActive: row.is_active === 1,
    };
}

export async function getExchangeRateSettings(): Promise<ExchangeRateSettingsSnapshot> {
    let rows: ExchangeRateSettingRow[] = [];

    try {
        rows = await listExchangeRateSettings('PLN');
    } catch (error) {
        if (!isPgSchemaCompatibilityError(error)) {
            throw error;
        }

        return {
            baseCurrency: 'PLN',
            settings: {
                EUR: { ...DEFAULT_SETTING },
                USD: { ...DEFAULT_SETTING },
            },
            updatedAt: null,
        };
    }

    const eur = rows.find((row) => row.target_currency === 'EUR');
    const usd = rows.find((row) => row.target_currency === 'USD');

    const updatedAt =
        rows
            .map((row) => Date.parse(row.updated_at))
            .filter((value) => Number.isFinite(value))
            .sort((left, right) => right - left)[0] ?? null;

    return {
        baseCurrency: 'PLN',
        settings: {
            EUR: toSetting(eur),
            USD: toSetting(usd),
        },
        updatedAt: updatedAt != null ? new Date(updatedAt).toISOString() : null,
    };
}

export async function updateExchangeRateSettings(input: {
    eur: ExchangeRateDisplaySettingInput;
    usd: ExchangeRateDisplaySettingInput;
    updatedBy?: number | null;
    source?: string;
    reason?: string;
}): Promise<ExchangeRateSettingsSnapshot> {
    const source = input.source?.trim() || 'admin-manual';
    const reason = input.reason?.trim() || null;

    const [currentSettings, currentRates] = await Promise.all([
        getExchangeRateSettings(),
        listExchangeRates('PLN'),
    ]);

    const currentRateByCurrency = new Map(
        currentRates.map((rate) => [rate.target_currency, rate.rate_value])
    );

    await Promise.all([
        upsertExchangeRateSetting({
            targetCurrency: 'EUR',
            marginBps: input.eur.marginBps,
            roundingMode: input.eur.roundingMode,
            roundingIncrement: input.eur.roundingIncrement,
            updatedBy: input.updatedBy ?? null,
        }),
        upsertExchangeRateSetting({
            targetCurrency: 'USD',
            marginBps: input.usd.marginBps,
            roundingMode: input.usd.roundingMode,
            roundingIncrement: input.usd.roundingIncrement,
            updatedBy: input.updatedBy ?? null,
        }),
    ]);

    await Promise.all([
        insertExchangeRateAuditLog({
            targetCurrency: 'EUR',
            previousRate: currentRateByCurrency.get('EUR') ?? null,
            nextRate: currentRateByCurrency.get('EUR') ?? null,
            previousMarginBps: currentSettings.settings.EUR.marginBps,
            nextMarginBps: input.eur.marginBps,
            source,
            reason,
            updatedBy: input.updatedBy ?? null,
        }),
        insertExchangeRateAuditLog({
            targetCurrency: 'USD',
            previousRate: currentRateByCurrency.get('USD') ?? null,
            nextRate: currentRateByCurrency.get('USD') ?? null,
            previousMarginBps: currentSettings.settings.USD.marginBps,
            nextMarginBps: input.usd.marginBps,
            source,
            reason,
            updatedBy: input.updatedBy ?? null,
        }),
    ]);

    return getExchangeRateSettings();
}
