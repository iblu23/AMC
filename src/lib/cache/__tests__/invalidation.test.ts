import { beforeEach, describe, expect, it, vi } from 'vitest';

const {
    revalidatePathMock,
    revalidateTagMock,
    invalidateByPrefixMock,
    redisInvalidateByPatternMock,
    bumpPriceListRevisionMock,
    clearPriceListInFlightRequestsMock,
} = vi.hoisted(() => ({
    revalidatePathMock: vi.fn(),
    revalidateTagMock: vi.fn(),
    invalidateByPrefixMock: vi.fn(),
    redisInvalidateByPatternMock: vi.fn(),
    bumpPriceListRevisionMock: vi.fn(),
    clearPriceListInFlightRequestsMock: vi.fn(),
}));

vi.mock('next/cache', () => ({
    revalidatePath: revalidatePathMock,
    revalidateTag: revalidateTagMock,
}));

vi.mock('../memory', () => ({
    apiCache: {
        invalidateByPrefix: invalidateByPrefixMock,
    },
    CACHE_PREFIX: {
        PROCEDURES: 'api:procedures:',
        NEWS: 'api:news:',
        STAFF: 'api:staff:',
        BOOKINGS: 'api:bookings:',
        ANALYTICS: 'api:analytics:',
        DASHBOARD: 'api:dashboard:',
        LOCATIONS: 'api:locations:',
        CHATBOT: 'api:chatbot:',
    },
}));

vi.mock('../redis', () => ({
    redisInvalidateByPattern: redisInvalidateByPatternMock,
}));

vi.mock('../priceListRealtime', () => ({
    bumpPriceListRevision: bumpPriceListRevisionMock,
}));

vi.mock('../priceListRequestCoalescing', () => ({
    clearPriceListInFlightRequests: clearPriceListInFlightRequestsMock,
}));

import { invalidateProceduresContent } from '../invalidation';

describe('cache invalidation', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        redisInvalidateByPatternMock.mockResolvedValue(0);
    });

    it('clears procedures caches, request coalescing, and bumps realtime revision', async () => {
        invalidateProceduresContent();

        expect(invalidateByPrefixMock).toHaveBeenCalledWith('api:procedures:');
        expect(redisInvalidateByPatternMock).toHaveBeenCalledWith('api:procedures:*');
        expect(clearPriceListInFlightRequestsMock).toHaveBeenCalledTimes(1);
        expect(bumpPriceListRevisionMock).toHaveBeenCalledWith('procedures-content-invalidated');
        expect(revalidateTagMock).toHaveBeenCalledWith('price-list', { expire: 0 });
        expect(revalidateTagMock).toHaveBeenCalledWith('procedures', { expire: 0 });
    });
});
