import { revalidatePath, revalidateTag } from 'next/cache';
import { apiCache, CACHE_PREFIX } from './memory';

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

export function invalidateNewsContent(slug?: string): void {
    apiCache.invalidateByPrefix(CACHE_PREFIX.NEWS);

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
    apiCache.invalidateByPrefix(CACHE_PREFIX.PROCEDURES);

    const canonicalPaths = appendSlugPath('/procedures', slug);
    const localizedLegacyPaths = appendSlugPath('/zabiegi', slug);

    for (const path of canonicalPaths) {
        revalidatePath(path);
    }

    revalidateLocalizedPaths(localizedLegacyPaths);

    revalidatePath('/sitemap.xml');
    revalidatePath('/api/sitemap/index');
    revalidatePath('/api/sitemap/procedures');
    revalidateTag('procedures');
}

export function invalidateStaffContent(): void {
    apiCache.invalidateByPrefix(CACHE_PREFIX.STAFF);

    revalidatePath('/zespol');
    revalidateLocalizedPaths(['/zespol']);
    revalidateTag('staff');
}
