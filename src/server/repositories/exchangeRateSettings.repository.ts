import { query } from '@/db/drizzle';

export type ExchangeRateSettingTarget = 'EUR' | 'USD';
export type ExchangeRateRoundingMode = 'HALF_UP' | 'UP' | 'DOWN';

export interface ExchangeRateSettingRow {
    target_currency: ExchangeRateSettingTarget;
    margin_bps: number;
    rounding_mode: ExchangeRateRoundingMode;
    rounding_increment: number;
    is_active: number;
    updated_by: number | null;
    updated_at: string;
}

export interface ExchangeRateWithMarginRow {
    target_currency: ExchangeRateSettingTarget;
    rate_value: number;
    source: string;
    fetched_at: string;
    margin_bps: number;
    rounding_mode: ExchangeRateRoundingMode;
    rounding_increment: number;
}

export async function listExchangeRateSettings(baseCurrency: 'PLN' = 'PLN') {
    const { rows } = await query<ExchangeRateSettingRow>(
        `SELECT
            target_currency,
            margin_bps,
            rounding_mode,
            rounding_increment::float8 as rounding_increment,
            is_active,
            updated_by,
            updated_at
         FROM exchange_rate_settings
         WHERE base_currency = $1
           AND target_currency = ANY($2)
         ORDER BY target_currency ASC`,
        [baseCurrency, ['EUR', 'USD']]
    );

    return rows;
}

export async function listExchangeRatesWithSettings(baseCurrency: 'PLN' = 'PLN') {
    const { rows } = await query<ExchangeRateWithMarginRow>(
        `SELECT
            er.target_currency,
            er.rate_value::float8 as rate_value,
            er.source,
            er.fetched_at,
            COALESCE(ers.margin_bps, 0) as margin_bps,
            COALESCE(ers.rounding_mode, 'HALF_UP') as rounding_mode,
            COALESCE(ers.rounding_increment, 0.01)::float8 as rounding_increment
         FROM exchange_rates er
         LEFT JOIN exchange_rate_settings ers
            ON ers.base_currency = er.base_currency
           AND ers.target_currency = er.target_currency
           AND ers.is_active = 1
         WHERE er.base_currency = $1
           AND er.target_currency = ANY($2)
         ORDER BY er.fetched_at DESC`,
        [baseCurrency, ['EUR', 'USD']]
    );

    const uniqueByCurrency = new Map<ExchangeRateSettingTarget, ExchangeRateWithMarginRow>();
    for (const row of rows) {
        if (!uniqueByCurrency.has(row.target_currency)) {
            uniqueByCurrency.set(row.target_currency, row);
        }
    }

    return Array.from(uniqueByCurrency.values());
}

export async function upsertExchangeRateSetting(input: {
    targetCurrency: ExchangeRateSettingTarget;
    marginBps: number;
    roundingMode: ExchangeRateRoundingMode;
    roundingIncrement: number;
    updatedBy?: number | null;
}) {
    await query(
        `INSERT INTO exchange_rate_settings (
            base_currency,
            target_currency,
            margin_bps,
            rounding_mode,
            rounding_increment,
            is_active,
            updated_by,
            created_at,
            updated_at
        ) VALUES ($1, $2, $3, $4, $5, 1, $6, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        ON CONFLICT (base_currency, target_currency)
        DO UPDATE SET
            margin_bps = EXCLUDED.margin_bps,
            rounding_mode = EXCLUDED.rounding_mode,
            rounding_increment = EXCLUDED.rounding_increment,
            is_active = 1,
            updated_by = EXCLUDED.updated_by,
            updated_at = CURRENT_TIMESTAMP`,
        [
            'PLN',
            input.targetCurrency,
            input.marginBps,
            input.roundingMode,
            input.roundingIncrement,
            input.updatedBy ?? null,
        ]
    );
}

export async function insertExchangeRateAuditLog(input: {
    targetCurrency: ExchangeRateSettingTarget;
    previousRate?: number | null;
    nextRate?: number | null;
    previousMarginBps?: number | null;
    nextMarginBps?: number | null;
    source: string;
    reason?: string | null;
    updatedBy?: number | null;
}) {
    await query(
        `INSERT INTO exchange_rate_audit_log (
            base_currency,
            target_currency,
            previous_rate,
            next_rate,
            previous_margin_bps,
            next_margin_bps,
            source,
            reason,
            updated_by,
            created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, CURRENT_TIMESTAMP)`,
        [
            'PLN',
            input.targetCurrency,
            input.previousRate ?? null,
            input.nextRate ?? null,
            input.previousMarginBps ?? null,
            input.nextMarginBps ?? null,
            input.source,
            input.reason ?? null,
            input.updatedBy ?? null,
        ]
    );
}
