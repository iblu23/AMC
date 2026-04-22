/**
 * /cennik currency URL ↔ RSC refresh coordination.
 * Keeps a stable snapshot of the `currency` search param for change detection
 * (missing param is distinct from an explicit value).
 */
export const CENNIK_CURRENCY_PARAM_NONE = '__none__';

/**
 * Map `?currency=` to a stable key for comparing URL state across updates.
 * Empty / invalid values collapse to `CENNIK_CURRENCY_PARAM_NONE` so
 * "no param" and "garbage" do not cause spurious RSC refresh loops; the
 * client still normalizes display currency via `normalizeDisplayCurrency`.
 */
export function snapshotCurrencySearchParam(currencyParam: string | null): string {
    const trimmed = currencyParam?.trim() ?? '';
    if (trimmed.length === 0) {
        return CENNIK_CURRENCY_PARAM_NONE;
    }
    const upper = trimmed.toUpperCase();
    if (upper.length === 3 && /^[A-Z]{3}$/.test(upper)) {
        return upper;
    }
    return CENNIK_CURRENCY_PARAM_NONE;
}

/**
 * @param previousSnapshot — `undefined` means "bootstrap" (no refresh on first read).
 */
export function shouldRscRefreshOnCurrencyParamSnapshotChange(
    previousSnapshot: string | undefined,
    nextSnapshot: string
): boolean {
    if (previousSnapshot === undefined) {
        return false;
    }
    return previousSnapshot !== nextSnapshot;
}
