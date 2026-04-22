type PriceListCoalescedResponse = {
    body: string;
    status: number;
    etag: string;
};

const inFlightRequests = new Map<string, Promise<PriceListCoalescedResponse>>();

export function getPriceListInFlightRequest(
    cacheKey: string
): Promise<PriceListCoalescedResponse> | undefined {
    return inFlightRequests.get(cacheKey);
}

export function setPriceListInFlightRequest(
    cacheKey: string,
    request: Promise<PriceListCoalescedResponse>
): void {
    inFlightRequests.set(cacheKey, request);
}

export function deletePriceListInFlightRequest(cacheKey: string): void {
    inFlightRequests.delete(cacheKey);
}

export function clearPriceListInFlightRequests(): void {
    inFlightRequests.clear();
}

export function hasPriceListInFlightRequest(cacheKey: string): boolean {
    return inFlightRequests.has(cacheKey);
}
