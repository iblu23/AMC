import { revalidatePath, revalidateTag } from 'next/cache';
import { apiCache, CACHE_PREFIX } from './memory';
import { redisInvalidateByPattern } from './redis';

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

    revalidatePath('/sitemap.xml');
    revalidatePath('/api/sitemap/index');
    revalidatePath('/api/sitemap/news');
    revalidateTag('news');
}

export function invalidateProceduresContent(slug?: string): void {
    invalidateBothTiers(CACHE_PREFIX.PROCEDURES);

    const canonicalPaths = appendSlugPath('/procedures', slug);
    const localizedLegacyPaths = appendSlugPath('/zabiegi', slug);

    for (const path of canonicalPaths) {
        revalidatePath(path);
    }

    revalidateLocalizedPaths(localizedLegacyPaths);

    // Price list page — shares the PROCEDURES cache prefix
    revalidatePath('/cennik');
    revalidateLocalizedPaths(['/cennik']);

    revalidatePath('/sitemap.xml');
    revalidatePath('/api/sitemap/index');
    revalidatePath('/api/sitemap/procedures');
    revalidateTag('procedures');
    revalidateTag('price-list');
}

export function invalidateStaffContent(): void {
    invalidateBothTiers(CACHE_PREFIX.STAFF);

    revalidatePath('/zespol');
    revalidateLocalizedPaths(['/zespol']);
    revalidateTag('staff');
}

export function invalidateBookingsContent(): void {
    invalidateBothTiers(CACHE_PREFIX.BOOKINGS);
    revalidateTag('bookings');
}

export function invalidateDashboardContent(): void {
    invalidateBothTiers(CACHE_PREFIX.DASHBOARD);
    invalidateBothTiers(CACHE_PREFIX.ANALYTICS);
    revalidateTag('dashboard');
}

export function invalidateLocationsContent(slug?: string): void {
    invalidateBothTiers(CACHE_PREFIX.LOCATIONS);

    const canonicalPaths = appendSlugPath('/locations', slug);
    for (const path of canonicalPaths) {
        revalidatePath(path);
    }

    revalidateTag('locations');
}

export function invalidateChatbotConfigCache(): void {
    invalidateBothTiers(CACHE_PREFIX.CHATBOT);
    revalidateTag('chatbot');
}
