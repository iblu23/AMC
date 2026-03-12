import { query } from '@/db/drizzle';

export interface ExchangeRateRow {
    target_currency: 'EUR' | 'USD';
    rate_value: number;
    source: string;
    fetched_at: string;
}

export async function listExchangeRates(baseCurrency: 'PLN' = 'PLN'): Promise<ExchangeRateRow[]> {
    const { rows } = await query<ExchangeRateRow>(
        `SELECT
            target_currency,
            rate_value::float8 as rate_value,
            source,
            fetched_at
         FROM exchange_rates
         WHERE base_currency = $1
           AND target_currency = ANY($2)
         ORDER BY fetched_at DESC`,
        [baseCurrency, ['EUR', 'USD']]
    );

    const uniqueByCurrency = new Map<'EUR' | 'USD', ExchangeRateRow>();
    for (const row of rows) {
        if (!uniqueByCurrency.has(row.target_currency)) {
            uniqueByCurrency.set(row.target_currency, row);
        }
    }

    return Array.from(uniqueByCurrency.values());
}

export async function upsertExchangeRate(input: {
    baseCurrency?: 'PLN';
    targetCurrency: 'EUR' | 'USD';
    rateValue: number;
    source: string;
    updatedBy?: number | null;
}) {
    await query(
        `INSERT INTO exchange_rates (
            base_currency,
            target_currency,
            rate_value,
            source,
            updated_by,
            fetched_at,
            created_at,
            updated_at
        ) VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        ON CONFLICT (base_currency, target_currency)
        DO UPDATE SET
            rate_value = EXCLUDED.rate_value,
            source = EXCLUDED.source,
            updated_by = EXCLUDED.updated_by,
            fetched_at = CURRENT_TIMESTAMP,
            updated_at = CURRENT_TIMESTAMP`,
        [
            input.baseCurrency ?? 'PLN',
            input.targetCurrency,
            input.rateValue,
            input.source,
            input.updatedBy ?? null,
        ]
    );
}
