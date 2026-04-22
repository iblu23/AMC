import { describe, expect, it } from 'vitest';
import {
    CENNIK_CURRENCY_PARAM_NONE,
    shouldRscRefreshOnCurrencyParamSnapshotChange,
    snapshotCurrencySearchParam,
} from './cennikCurrencySync';

describe('snapshotCurrencySearchParam', () => {
    it('maps null and empty to none sentinel', () => {
        expect(snapshotCurrencySearchParam(null)).toBe(CENNIK_CURRENCY_PARAM_NONE);
        expect(snapshotCurrencySearchParam('')).toBe(CENNIK_CURRENCY_PARAM_NONE);
        expect(snapshotCurrencySearchParam('   ')).toBe(CENNIK_CURRENCY_PARAM_NONE);
    });

    it('normalises valid ISO codes', () => {
        expect(snapshotCurrencySearchParam('eur')).toBe('EUR');
        expect(snapshotCurrencySearchParam(' PLN ')).toBe('PLN');
    });

    it('maps invalid tokens to none sentinel to avoid refresh storms', () => {
        expect(snapshotCurrencySearchParam('EU')).toBe(CENNIK_CURRENCY_PARAM_NONE);
        expect(snapshotCurrencySearchParam('ABCD')).toBe(CENNIK_CURRENCY_PARAM_NONE);
    });
});

describe('shouldRscRefreshOnCurrencyParamSnapshotChange', () => {
    it('never refreshes on bootstrap', () => {
        expect(shouldRscRefreshOnCurrencyParamSnapshotChange(undefined, 'EUR')).toBe(false);
        expect(shouldRscRefreshOnCurrencyParamSnapshotChange(undefined, CENNIK_CURRENCY_PARAM_NONE)).toBe(
            false
        );
    });

    it('refreshes when snapshot changes', () => {
        expect(shouldRscRefreshOnCurrencyParamSnapshotChange(CENNIK_CURRENCY_PARAM_NONE, 'EUR')).toBe(
            true
        );
        expect(shouldRscRefreshOnCurrencyParamSnapshotChange('EUR', 'USD')).toBe(true);
    });

    it('does not refresh when snapshot is unchanged', () => {
        expect(shouldRscRefreshOnCurrencyParamSnapshotChange('EUR', 'EUR')).toBe(false);
        expect(shouldRscRefreshOnCurrencyParamSnapshotChange(CENNIK_CURRENCY_PARAM_NONE, CENNIK_CURRENCY_PARAM_NONE)).toBe(
            false
        );
    });
});
