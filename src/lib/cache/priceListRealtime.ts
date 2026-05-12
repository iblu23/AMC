let priceListRevision = 0;
let lastChangedAtIso = new Date(0).toISOString();
/** Most recently published FX revision token, propagated to SSE clients. */
let currentFxRevision = 'unavailable';

export type PriceListRealtimeSnapshot = {
    revision: number;
    changedAt: string;
    /** FX revision token from the latest published ExchangeRatesSnapshot. */
    fxRevision: string;
};

export function bumpPriceListRevision(
    _reason: string = 'unspecified',
    fxRevision?: string
): PriceListRealtimeSnapshot {
    priceListRevision += 1;
    lastChangedAtIso = new Date().toISOString();
    if (fxRevision !== undefined) {
        currentFxRevision = fxRevision;
    }

    return {
        revision: priceListRevision,
        changedAt: lastChangedAtIso,
        fxRevision: currentFxRevision,
    };
}

/**
 * Update the cached FX revision without bumping the price-list revision counter.
 * Used when only FX rates change but the price-list data itself hasn't changed yet.
 */
export function setCurrentFxRevision(revision: string): void {
    currentFxRevision = revision;
}

export function getPriceListRealtimeSnapshot(): PriceListRealtimeSnapshot {
    return {
        revision: priceListRevision,
        changedAt: lastChangedAtIso,
        fxRevision: currentFxRevision,
    };
}

export function serializePriceListRealtimeEvent(snapshot: PriceListRealtimeSnapshot): string {
    return JSON.stringify(snapshot);
}
