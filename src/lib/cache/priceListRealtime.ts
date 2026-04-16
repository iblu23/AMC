let priceListRevision = 0;
let lastChangedAtIso = new Date(0).toISOString();

export type PriceListRealtimeSnapshot = {
    revision: number;
    changedAt: string;
};

export function bumpPriceListRevision(_reason: string = 'unspecified'): PriceListRealtimeSnapshot {
    priceListRevision += 1;
    lastChangedAtIso = new Date().toISOString();

    return {
        revision: priceListRevision,
        changedAt: lastChangedAtIso,
    };
}

export function getPriceListRealtimeSnapshot(): PriceListRealtimeSnapshot {
    return {
        revision: priceListRevision,
        changedAt: lastChangedAtIso,
    };
}

export function serializePriceListRealtimeEvent(snapshot: PriceListRealtimeSnapshot): string {
    return JSON.stringify(snapshot);
}
