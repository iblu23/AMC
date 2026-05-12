import { revalidatePath, revalidateTag } from 'next/cache';
import { apiCache, CACHE_PREFIX } from './memory';
import { redisInvalidateByPattern } from './redis';
import { bumpPriceListRevision, setCurrentFxRevision } from './priceListRealtime';
import { clearPriceListInFlightRequests } from './priceListRequestCoalescing';
import { invalidateAllSnapshots } from '@/server/services/priceListSnapshotService';

const LOCALES = ['pl', 'en', 'de'] as const;

function revalidateLocalizedPaths(paths: string[]): void {
    for (const locale of LOCALES) {
        for (const path of paths) {
            revalidatePath(`/${locale}${path}`);
        }
    }
}

function appendSlugPath(path: string, slug: string | undefined): string[] {
    if (!slug || !slug.trim()) {
        return [path];
    }

    const normalizedSlug = slug.trim();
    return [path, `${path}/${normalizedSlug}`];
}

/**
 * Invalidate a cache prefix from both L1 (in-memory) and L2 (Redis).
 * Redis invalidation is fire-and-forget to avoid blocking the caller.
 */
function invalidateBothTiers(prefix: string): void {
    apiCache.invalidateByPrefix(prefix);
    // Fire-and-forget — Redis failures are logged inside redisInvalidateByPattern
    void redisInvalidateByPattern(`${prefix}*`);
}

export function invalidateNewsContent(slug?: string): void {
    invalidateBothTiers(CACHE_PREFIX.NEWS);

    const canonicalPaths = appendSlugPath('/news', slug);
    const localizedLegacyPaths = appendSlugPath('/aktualnosci', slug);

    for (const path of canonicalPaths) {
        revalidatePath(path);
    }

    revalidateLocalizedPaths(localizedLegacyPaths);

    // Purge CDN cache for the news API endpoint
    revalidatePath('/api/news');

    revalidatePath('/sitemap.xml');
    revalidatePath('/api/sitemap/index');
    revalidatePath('/api/sitemap/news');
    revalidateTag('news', { expire: 0 });
}

export function invalidateProceduresContent(slug?: string, procedureId?: number): void {
    invalidateBothTiers(CACHE_PREFIX.PROCEDURES);

    // Bust detail cache entries (all locale variants) for the affected record.
    if (slug) {
        invalidateBothTiers(`${CACHE_PREFIX.PROCEDURE_DETAIL}${slug}:`);
    }
    if (procedureId) {
        invalidateBothTiers(`${CACHE_PREFIX.PROCEDURE_DETAIL}${procedureId}:`);
    }

    clearPriceListInFlightRequests();
    invalidateAllSnapshots();
    bumpPriceListRevision('procedures-content-invalidated');

    const canonicalPaths = appendSlugPath('/procedures', slug);
    const localizedLegacyPaths = appendSlugPath('/zabiegi', slug);

    for (const path of canonicalPaths) {
        revalidatePath(path);
    }

    revalidateLocalizedPaths(localizedLegacyPaths);

    // Purge CDN cache for API endpoints that serve procedure data.
    // The middleware applies s-maxage on these routes; without explicit
    // revalidation the CDN can serve stale responses for minutes.
    revalidatePath('/api/procedures');
    revalidatePath('/api/procedures/featured');
    revalidatePath('/api/procedures/price-list');
    revalidatePath('/api/procedure-categories');
    revalidateTag('price-list:procedure-categories', { expire: 0 });
    // Purge individual procedure cache entries so admin GET fetches fresh state
    // immediately after a PUT save (bypasses the s-maxage=300 CDN window).
    if (slug) {
        revalidatePath(`/api/procedures/${slug}`);
    }
    if (procedureId) {
        revalidatePath(`/api/procedures/${procedureId}`);
    }

    // Price list page — shares the PROCEDURES cache prefix
    revalidatePath('/cennik');
    revalidateLocalizedPaths(['/cennik']);

    revalidatePath('/sitemap.xml');
    revalidatePath('/api/sitemap/index');
    revalidatePath('/procedures-sitemap.xml');
    revalidateTag('procedures', { expire: 0 });
    revalidateTag('price-list', { expire: 0 });
}

export function invalidateStaffContent(): void {
    invalidateBothTiers(CACHE_PREFIX.STAFF);

    revalidatePath('/zespol');
    revalidateLocalizedPaths(['/zespol']);

    // Purge CDN cache for the staff API endpoint
    revalidatePath('/api/staff');
    revalidatePath('/staff-sitemap.xml');
    revalidatePath('/sitemap.xml');
    revalidatePath('/api/sitemap/index');

    revalidateTag('staff', { expire: 0 });

    // When a doctor's is_active or is_doctor flag changes, the pricing-doctors
    // list served by /api/procedures/doctors must also be purged immediately.
    // Without this, the price-list dropdown can remain stale for up to 1 hour
    // (PRICE_LIST_CACHE_CONFIG.PRICING_DOCTORS TTL) after the admin toggle.
    revalidatePath('/api/procedures/doctors');
    revalidateTag('price-list:pricing-doctors', { expire: 0 });
    clearPriceListInFlightRequests();
    bumpPriceListRevision('staff-status-changed');
}

export function invalidateBookingsContent(): void {
    invalidateBothTiers(CACHE_PREFIX.BOOKINGS);
    revalidateTag('bookings', { expire: 0 });
}

export function invalidateDashboardContent(): void {
    invalidateBothTiers(CACHE_PREFIX.DASHBOARD);
    invalidateBothTiers(CACHE_PREFIX.ANALYTICS);
    revalidateTag('dashboard', { expire: 0 });
}

export function invalidateLocationsContent(slug?: string): void {
    invalidateBothTiers(CACHE_PREFIX.LOCATIONS);

    const canonicalPaths = appendSlugPath('/locations', slug);
    for (const path of canonicalPaths) {
        revalidatePath(path);
    }

    revalidateTag('locations', { expire: 0 });
}

export function invalidateChatbotConfigCache(): void {
    invalidateBothTiers(CACHE_PREFIX.CHATBOT);
    revalidateTag('chatbot', { expire: 0 });
}

/**
 * Invalidate all caches that depend on FX exchange rates.
 *
 * Called after every successful FX refresh (cron, admin manual, or rate-setting change)
 * to propagate the new revision to SSE clients and clear stale price-list responses.
 *
 * @param fxRevision - The new revision token from ExchangeRatesSnapshot.revision
 */
export function invalidateFxContent(fxRevision?: string): void {
    // Update the in-process FX revision reference so SSE events carry the new token.
    if (fxRevision) {
        setCurrentFxRevision(fxRevision);
    }

    // Price-list responses embed converted prices — must be re-computed after a rate change.
    invalidateBothTiers(CACHE_PREFIX.PROCEDURES);
    clearPriceListInFlightRequests();
    invalidateAllSnapshots();

    // Bump SSE counter so connected clients receive a push notification.
    bumpPriceListRevision('fx-rates-refreshed', fxRevision);

    // Revalidate Next.js data cache for the price-list route.
    revalidatePath('/api/procedures/price-list');
    revalidatePath('/api/exchange-rates');
    revalidateTag('price-list', { expire: 0 });
}
