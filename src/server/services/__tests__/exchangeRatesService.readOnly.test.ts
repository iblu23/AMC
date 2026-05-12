/**
 * Phase-1 + Phase-2 currency architecture — behavioral tests.
 *
 * Verifies that:
 * - `readExchangeRatesSnapshot` is a lock-free memory read (after hydration).
 * - Hydration uses DB / durability only; hot reads do not hit repositories.
 * - Concurrent `refreshExchangeRatesFromExternal` calls are deduplicated.
 * - Refresh failures preserve the in-memory snapshot.
 */

import { describe, expect, it, vi, beforeEach } from 'vitest';
import type { ExchangeRateRow } from '@/server/repositories/exchangeRates.repository';

// ---------------------------------------------------------------------------
// Repository mocks (must appear before any service import)
// ---------------------------------------------------------------------------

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
    log: {
        info: vi.fn(),
        warn: vi.fn(),
        error: vi.fn(),
    },
}));

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function buildFreshRow(currency: string, rateValue: number, daysAgo = 0): ExchangeRateRow {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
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

function freshRows(): ExchangeRateRow[] {
    return [buildFreshRow('EUR', 0.25), buildFreshRow('USD', 0.23)];
}

function staleRows(): ExchangeRateRow[] {
    return [buildFreshRow('EUR', 0.25, 3), buildFreshRow('USD', 0.23, 3)];
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('readExchangeRatesSnapshot — read-only contract', () => {
    beforeEach(() => {
        vi.resetModules();
        mockListExchangeRatesWithSettings.mockReset();
        mockListExchangeRates.mockReset();
        mockUpsertExchangeRate.mockReset();
        vi.mocked(globalThis.fetch ?? (() => {})).mockReset?.();
    });

    it('returns a snapshot without calling globalThis.fetch (no NBP call)', async () => {
        mockListExchangeRatesWithSettings.mockResolvedValue(freshRows());

        const { readExchangeRatesSnapshot, ensureFxSnapshotHydrated } = await import(
            '@/server/services/exchangeRatesService'
        );

        await ensureFxSnapshotHydrated();

        const fetchSpy = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Should not call fetch'));

        expect(() => readExchangeRatesSnapshot()).not.toThrow();
        expect(fetchSpy).not.toHaveBeenCalled();

        fetchSpy.mockRestore();
    });

    it('returns snapshot with revision equal to fetchedAt', async () => {
        mockListExchangeRatesWithSettings.mockResolvedValue(freshRows());

        const { readExchangeRatesSnapshot, ensureFxSnapshotHydrated } = await import(
            '@/server/services/exchangeRatesService'
        );

        await ensureFxSnapshotHydrated();

        const snapshot = readExchangeRatesSnapshot();
        expect(snapshot.revision).toBe(snapshot.fetchedAt);
        expect(snapshot.revision).not.toBe('unavailable');
    });

    it('returns effectiveDate as YYYY-MM-DD string', async () => {
        mockListExchangeRatesWithSettings.mockResolvedValue(freshRows());

        const { readExchangeRatesSnapshot, ensureFxSnapshotHydrated } = await import(
            '@/server/services/exchangeRatesService'
        );

        await ensureFxSnapshotHydrated();

        const snapshot = readExchangeRatesSnapshot();
        expect(snapshot.effectiveDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });

    it('returns stale:true for a snapshot older than today without blocking', async () => {
        mockListExchangeRatesWithSettings.mockResolvedValue(staleRows());

        const { readExchangeRatesSnapshot, ensureFxSnapshotHydrated } = await import(
            '@/server/services/exchangeRatesService'
        );

        await ensureFxSnapshotHydrated();

        const t0 = Date.now();
        const snapshot = readExchangeRatesSnapshot();
        const elapsed = Date.now() - t0;

        expect(snapshot.stale).toBe(true);
        expect(elapsed).toBeLessThan(500);
    });

    it('surfaces revision and effectiveDate even on stale snapshots', async () => {
        mockListExchangeRatesWithSettings.mockResolvedValue(staleRows());

        const { readExchangeRatesSnapshot, ensureFxSnapshotHydrated } = await import(
            '@/server/services/exchangeRatesService'
        );

        await ensureFxSnapshotHydrated();

        const snapshot = readExchangeRatesSnapshot();
        expect(snapshot.stale).toBe(true);
        expect(snapshot.revision).toBeTruthy();
        expect(snapshot.effectiveDate).toBeTruthy();
    });

    it('returns unavailable sentinel when DB throws a schema-compatibility error', async () => {
        const pgSchemaError = Object.assign(new Error('table not found'), { code: '42P01' });
        mockListExchangeRatesWithSettings.mockRejectedValue(pgSchemaError);

        const { readExchangeRatesSnapshot, ensureFxSnapshotHydrated } = await import(
            '@/server/services/exchangeRatesService'
        );

        await ensureFxSnapshotHydrated();

        const snapshot = readExchangeRatesSnapshot();
        expect(snapshot.stale).toBe(true);
        expect(snapshot.revision).toBe('unavailable');
        expect(snapshot.source).toBe('unavailable');
    });
});

describe('readExchangeRatesSnapshot — memory snapshot after hydration', () => {
    beforeEach(() => {
        vi.resetModules();
        mockListExchangeRatesWithSettings.mockReset();
        mockListExchangeRates.mockReset();
        mockUpsertExchangeRate.mockReset();
    });

    it('returns hydrated snapshot from memory without additional DB reads', async () => {
        mockListExchangeRatesWithSettings.mockResolvedValue(freshRows());

        const { readExchangeRatesSnapshot, ensureFxSnapshotHydrated } = await import(
            '@/server/services/exchangeRatesService'
        );

        await ensureFxSnapshotHydrated();
        mockListExchangeRatesWithSettings.mockClear();

        const snapshot = readExchangeRatesSnapshot();
        expect(snapshot.revision).toBeTruthy();
        expect(mockListExchangeRatesWithSettings).not.toHaveBeenCalled();
    });
});

describe('refreshExchangeRatesFromExternal — concurrency deduplication', () => {
    beforeEach(() => {
        vi.resetModules();
        mockListExchangeRatesWithSettings.mockReset();
        mockListExchangeRates.mockReset();
        mockUpsertExchangeRate.mockReset();
    });

    it('issues only one NBP fetch when called concurrently', async () => {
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

        const fetchSpy = vi.spyOn(globalThis, 'fetch').mockReturnValue(nbpPending);
        mockUpsertExchangeRate.mockResolvedValue(undefined);
        mockListExchangeRatesWithSettings.mockResolvedValue(freshRows());

        const { refreshExchangeRatesFromExternal } = await import(
            '@/server/services/exchangeRatesService'
        );

        const [p1, p2, p3] = [
            refreshExchangeRatesFromExternal({ bypassCooldown: true }),
            refreshExchangeRatesFromExternal({ bypassCooldown: true }),
            refreshExchangeRatesFromExternal({ bypassCooldown: true }),
        ];

        resolveNbp({
            ok: true,
            json: async () => nbpPayload,
        } as Response);

        await Promise.all([p1, p2, p3]);

        expect(fetchSpy).toHaveBeenCalledTimes(1);

        fetchSpy.mockRestore();
    });

    it('propagates rejection to all concurrent callers when NBP fetch fails', async () => {
        const fetchSpy = vi
            .spyOn(globalThis, 'fetch')
            .mockRejectedValue(new Error('NBP offline'));

        const { refreshExchangeRatesFromExternal } = await import(
            '@/server/services/exchangeRatesService'
        );

        const results = await Promise.allSettled([
            refreshExchangeRatesFromExternal({ bypassCooldown: true }),
            refreshExchangeRatesFromExternal({ bypassCooldown: true }),
        ]);

        expect(results.every((r) => r.status === 'rejected')).toBe(true);
        // fetchExternalRatesFromProvider retries twice per invocation (maxAttempts=2).
        // Both concurrent callers share the same in-flight promise, so retries happen
        // once — resulting in exactly 2 fetch calls (not 2×2=4).
        expect(fetchSpy).toHaveBeenCalledTimes(2);

        fetchSpy.mockRestore();
    });
});

describe('refreshExchangeRatesFromExternal — last known good preservation', () => {
    beforeEach(() => {
        vi.resetModules();
        mockListExchangeRatesWithSettings.mockReset();
        mockListExchangeRates.mockReset();
        mockUpsertExchangeRate.mockReset();
    });

    it('preserves the last known good revision when upserts all fail', async () => {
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

        vi.spyOn(globalThis, 'fetch').mockResolvedValue({
            ok: true,
            json: async () => nbpPayload,
        } as Response);

        mockUpsertExchangeRate.mockRejectedValue(new Error('DB write error'));
        mockListExchangeRatesWithSettings.mockResolvedValue(freshRows());

        const {
            refreshExchangeRatesFromExternal,
            readExchangeRatesSnapshot,
            ensureFxSnapshotHydrated,
        } = await import('@/server/services/exchangeRatesService');

        await ensureFxSnapshotHydrated();
        const revisionBefore = readExchangeRatesSnapshot().revision;

        await expect(refreshExchangeRatesFromExternal({ bypassCooldown: true })).rejects.toThrow();

        const snapshot = readExchangeRatesSnapshot();
        expect(snapshot.revision).toBe(revisionBefore);
    });
});
