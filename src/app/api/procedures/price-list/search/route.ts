import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { listProcedurePriceList } from '@/server/controllers/procedures';
import { logger } from '@/lib/client-logger';
import { resolveRequestedCurrency } from '@/server/services/requestCurrencyResolver';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Server-Side Search API for Price List
 *
 * Endpoint: GET /api/procedures/price-list/search
 * Query params:
 *   - q: search query (required)
 *   - lang: language code (optional, defaults to 'pl')
 *   - currency: price display currency (optional, defaults to 'PLN')
 *   - limit: max results (optional, defaults to 50, max 100)
 *   - offset: pagination offset (optional, defaults to 0)
 *
 * Response:
 * {
 *   results: UnifiedProcedureRow[],
 *   totalCount: number,
 *   query: string,
 *   executionTimeMs: number
 * }
 *
 * Benefits over client-side search:
 * - Fast substring/prefix matching on full dataset
 * - Server can rank by relevance (procedurefrequency, doctor availability)
 * - Reduces client memory usage for large datasets
 * - Better for international pagination (multi-language support)
 * - Foundation for future real-time search with SSE
 */

const SearchQuerySchema = z.object({
    q: z.string().min(1).max(80), // Query must be 1-80 chars
    lang: z.enum(['pl', 'en', 'de']).optional().default('pl'),
    limit: z.number().int().min(1).max(100).optional().default(50),
    offset: z.number().int().min(0).optional().default(0),
});

interface SearchResult {
    procedureId: string;
    procedureName: string;
    categoryName: string;
    priceRangeMin?: number;
    priceRangeMax?: number;
    displayPrice?: string;
    doctorCount: number;
    relevanceScore: number; // 0-1, higher = better match
}

type PriceListControllerRow = {
    id: string | number;
    name?: string;
    procedureName?: string;
    category?: string;
    priceRangeMin?: number;
    priceRangeMax?: number;
    price?: string;
};

type PriceListControllerPayload = {
    data?: PriceListControllerRow[];
};

/**
 * Calculate relevance score for a procedure based on search query
 * Prioritizes:
 * 1. Exact name match (1.0)
 * 2. Name prefix match (0.9)
 * 3. Category match (0.7)
 * 4. Substring match (0.5)
 */
function calculateRelevance(
    query: string,
    procedure: { name: string; categoryName?: string }
): number {
    const q = query.toLowerCase();
    const pName = procedure.name.toLowerCase();
    const pCat = procedure.categoryName?.toLowerCase() ?? '';

    if (pName === q) return 1.0; // Exact match
    if (pName.startsWith(q)) return 0.9; // Prefix match
    if (pCat.includes(q)) return 0.7; // Category match
    if (pName.includes(q)) return 0.5; // Substring match
    return 0; // No match
}

export async function GET(request: NextRequest) {
    const startTime = performance.now();

    try {
        // Parse and validate query parameters
        const searchParams = request.nextUrl.searchParams;
        const parsed = SearchQuerySchema.safeParse({
            q: searchParams.get('q'),
            lang: searchParams.get('lang'),
            limit: searchParams.get('limit') ? parseInt(searchParams.get('limit')!, 10) : undefined,
            offset: searchParams.get('offset')
                ? parseInt(searchParams.get('offset')!, 10)
                : undefined,
        });

        if (!parsed.success) {
            return NextResponse.json(
                {
                    error: 'Invalid search parameters',
                    details: parsed.error.flatten().fieldErrors,
                },
                { status: 400 }
            );
        }

        const { q, lang, limit, offset } = parsed.data;
        const currencyResolution = await resolveRequestedCurrency(request);
        if (currencyResolution.invalidQueryCurrency) {
            return NextResponse.json(
                {
                    error: 'Invalid currency parameter',
                    details: {
                        currency: [
                            `Unsupported currency: ${currencyResolution.invalidQueryCurrency}`,
                        ],
                    },
                },
                { status: 400 }
            );
        }
        const currency = currencyResolution.currency;

        // Fetch full price list (server-side cache hit likely)
        // Create a mock NextRequest with query params for the controller
        const mockRequest = new NextRequest(
            new URL(`/api/procedures/price-list?lang=${lang}&currency=${currency}`, request.url),
            { method: 'GET' }
        );
        const priceListResponse = await listProcedurePriceList(mockRequest);
        const priceListData = (await priceListResponse.json()) as PriceListControllerPayload;
        const priceList: PriceListControllerRow[] = priceListData.data ?? [];

        if (!priceList || priceList.length === 0) {
            return NextResponse.json(
                { results: [], totalCount: 0, query: q },
                {
                    headers: {
                        'Cache-Control': 'public, max-age=60, stale-while-revalidate=300',
                        'X-Search-Cache': 'MISS',
                    },
                }
            );
        }

        // Flatten and search all procedures
        const allProcedures: SearchResult[] = [];
        const procedureSet = new Set<string>(); // Deduplicate by procedure ID

        for (const item of priceList) {
            if (item && typeof item === 'object') {
                const itemId = String(item.id);
                if (!procedureSet.has(itemId)) {
                    procedureSet.add(itemId);
                    const relevance = calculateRelevance(q, {
                        name: item.name ?? item.procedureName ?? '',
                        categoryName: item.category ?? '',
                    });

                    if (relevance > 0) {
                        allProcedures.push({
                            procedureId: itemId,
                            procedureName: item.name ?? item.procedureName ?? '',
                            categoryName: item.category ?? '',
                            priceRangeMin: item.priceRangeMin,
                            priceRangeMax: item.priceRangeMax,
                            displayPrice: item.price,
                            doctorCount: 0,
                            relevanceScore: relevance,
                        });
                    }
                }
            }
        }

        // Sort by relevance (descending) then by name (ascending)
        const sorted = allProcedures.sort((a, b) => {
            if (b.relevanceScore !== a.relevanceScore) {
                return b.relevanceScore - a.relevanceScore; // Higher score first
            }
            return a.procedureName.localeCompare(b.procedureName); // Alphabetical
        });

        // Paginate
        const totalCount = sorted.length;
        const results = sorted.slice(offset, offset + limit);

        // Calculate execution time
        const executionTimeMs = Math.round(performance.now() - startTime);

        // Set cache headers: cacheable for 10 minutes when user is searching
        // (more aggressive than homepage since search results are more stable)
        return NextResponse.json(
            {
                results,
                totalCount,
                query: q,
                executionTimeMs,
                pagination: {
                    limit,
                    offset,
                    hasMore: offset + limit < totalCount,
                },
            },
            {
                headers: {
                    'Cache-Control': 'public, max-age=600, stale-while-revalidate=3600',
                    'X-Search-Results': results.length.toString(),
                    'X-Execution-Time': `${executionTimeMs}ms`,
                },
            }
        );
    } catch (error) {
        logger.error('Search API error', {
            error,
            query: request.nextUrl.searchParams.get('q'),
        });

        return NextResponse.json(
            { error: 'Search failed', message: 'An error occurred while searching procedures' },
            {
                status: 500,
                headers: {
                    'Cache-Control': 'no-cache, no-store, must-revalidate',
                },
            }
        );
    }
}

export const revalidate = 3600; // Revalidate every hour for ISR
