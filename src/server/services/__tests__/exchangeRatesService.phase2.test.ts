/**
 * Phase-2 currency architecture — process-local atomic FX snapshot.
 */

import { describe, expect, it, vi, beforeEach } from 'vitest';
import type { ExchangeRateRow } from '@/server/repositories/exchangeRates.repository';

const mockListExchangeRatesWithSettings = vi.fn<() => Promise<ExchangeRateRow[]>>();
const mockListExchangeRates = vi.fn<() => Promise<ExchangeRateRow[]>>();
const mockUpsertExchangeRate = vi.fn<() => Promise<void>>();

vi.mock('@/server/repositories/exchangeRates.repository', () => ({
    listExchangeRates: () => mockListExchangeRates(),
    upsertExchangeRate: () => mockUpsertExchangeRate(),
}));

vi.mock('@/server/repositories/exchangeRateSettings.repository', () => ({
    listExchangeRatesWithSettings: () => mockListExchangeRatesWithSettings(),
    insertExchangeRateAuditLog: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('@/lib/logger', () => ({
    log: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}));

function buildFreshRow(currency: string, rateValue: number): ExchangeRateRow {
    const d = new Date();
    return {
        id: 1,
        base_currency: 'PLN',
        target_currency: currency,
        rate_value: rateValue,
        source: 'external-feed',
        fetched_at: d.toISOString(),
        updated_by: null,
        created_at: d.toISOString(),
        updated_at: d.toISOString(),
    } as ExchangeRateRow;
}

describe('exchangeRatesService Phase 2 — in-memory snapshot store', () => {
    beforeEach(() => {
        vi.resetModules();
        mockListExchangeRatesWithSettings.mockReset();
        mockListExchangeRates.mockReset();
        mockUpsertExchangeRate.mockReset();
    });

    it('startup hydration publishes DB snapshot into memory', async () => {
        mockListExchangeRatesWithSettings.mockResolvedValue([
            buildFreshRow('EUR', 0.25),
            buildFreshRow('USD', 0.23),
        ]);

        const { ensureFxSnapshotHydrated, getFxSnapshotSync, validateFxSnapshot } = await import(
            '@/server/services/exchangeRatesService'
        );

        await ensureFxSnapshotHydrated();

        const snap = getFxSnapshotSync();
        expect(validateFxSnapshot(snap)).toBe(true);
        expect(snap.revision).not.toBe('unavailable');
    });

    it('rejects invalid snapshot and preserves prior reference', async () => {
        mockListExchangeRatesWithSettings.mockResolvedValue([
            buildFreshRow('EUR', 0.25),
            buildFreshRow('USD', 0.23),
        ]);

        const {
            ensureFxSnapshotHydrated,
            getFxSnapshotSync,
            publishFxSnapshotIfValid,
        } = await import('@/server/services/exchangeRatesService');

        await ensureFxSnapshotHydrated();
        const beforeRef = getFxSnapshotSync();
        const beforeRevision = beforeRef.revision;

        const corrupted = {
            ...beforeRef,
            baseCurrency: 'USD' as 'PLN',
        };

        expect(publishFxSnapshotIfValid(corrupted)).toBe(false);
        expect(getFxSnapshotSync()).toBe(beforeRef);
        expect(getFxSnapshotSync().revision).toBe(beforeRevision);
    });

    it('validateFxSnapshot rejects PLN base rate !== 1', async () => {
        mockListExchangeRatesWithSettings.mockResolvedValue([
            buildFreshRow('EUR', 0.25),
            buildFreshRow('USD', 0.23),
        ]);

        const { ensureFxSnapshotHydrated, getFxSnapshotSync, publishFxSnapshotIfValid } =
            await import('@/server/services/exchangeRatesService');

        await ensureFxSnapshotHydrated();
        const good = getFxSnapshotSync();
        const broken = {
            ...good,
            rates: { ...good.rates, PLN: 2 },
        };

        expect(publishFxSnapshotIfValid(broken)).toBe(false);
    });

    it('lock-free reads return the same object reference until publish', async () => {
        mockListExchangeRatesWithSettings.mockResolvedValue([
            buildFreshRow('EUR', 0.25),
            buildFreshRow('USD', 0.23),
        ]);

        const { ensureFxSnapshotHydrated, getFxSnapshotSync } = await import(
            '@/server/services/exchangeRatesService'
        );

        await ensureFxSnapshotHydrated();
        const refs = new Set<unknown>();
        for (let i = 0; i < 5000; i++) {
            refs.add(getFxSnapshotSync());
        }
        expect(refs.size).toBe(1);
    });

    it('getFxSnapshotSync burst reads stay within sub-millisecond budget per batch', async () => {
        mockListExchangeRatesWithSettings.mockResolvedValue([
            buildFreshRow('EUR', 0.25),
            buildFreshRow('USD', 0.23),
        ]);

        const { ensureFxSnapshotHydrated, getFxSnapshotSync } = await import(
            '@/server/services/exchangeRatesService'
        );

        await ensureFxSnapshotHydrated();

        const iterations = 10_000;
        const t0 = performance.now();
        for (let i = 0; i < iterations; i++) {
            getFxSnapshotSync();
        }
        const ms = performance.now() - t0;
        expect(ms).toBeLessThan(50);
    });

    it('concurrent readers keep prior snapshot until refresh completes', async () => {
        let resolveNbp!: (value: Response) => void;
        const nbpPending = new Promise<Response>((resolve) => {
            resolveNbp = resolve;
        });

        const nbpPayload = [
            {
                table: 'A',
                no: '001/A/NBP/2026',
                effectiveDate: '2026-05-12',
                rates: [
                    { currency: 'euro', code: 'EUR', mid: 4.25 },
                    { currency: 'dolar', code: 'USD', mid: 4.0 },
                ],
            },
        ];

        mockListExchangeRatesWithSettings.mockResolvedValue([
            buildFreshRow('EUR', 0.111),
            buildFreshRow('USD', 0.222),
        ]);
        mockUpsertExchangeRate.mockResolvedValue(undefined);

        const fetchSpy = vi.spyOn(globalThis, 'fetch').mockReturnValue(nbpPending);

        const { ensureFxSnapshotHydrated, getFxSnapshotSync, refreshExchangeRatesFromExternal } =
            await import('@/server/services/exchangeRatesService');

        await ensureFxSnapshotHydrated();
        const refBefore = getFxSnapshotSync();

        const refreshPromise = refreshExchangeRatesFromExternal({ bypassCooldown: true });

        const readRefs: unknown[] = [];
        for (let i = 0; i < 200; i++) {
            readRefs.push(getFxSnapshotSync());
        }

        expect(readRefs.every((r) => r === refBefore)).toBe(true);

        resolveNbp({ ok: true, json: async () => nbpPayload } as Response);
        await refreshPromise;

        expect(getFxSnapshotSync()).not.toBe(refBefore);

        fetchSpy.mockRestore();
    });
});
