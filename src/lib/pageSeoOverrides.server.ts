import 'server-only';

import { and, eq } from 'drizzle-orm';
import { revalidatePath, revalidateTag, unstable_cache } from 'next/cache';

import { db } from '@/db/drizzle';
import { pageSeoOverrides } from '@/db/schema';
import { log } from '@/lib/logger';

import {
    createEmptyPageSeoOverride,
    isPageSeoKey,
    isPageSeoLocale,
    normalizePageSeoOverride,
    PAGE_SEO_LOCALES,
    type PageSeoKey,
    type PageSeoLocale,
    type PageSeoOverride,
} from './pageSeoOverrides';

let hasWarnedAboutSeoOverrideSchemaCompatibility = false;

function getErrorCode(candidate: unknown): string {
    if (!candidate || typeof candidate !== 'object') return '';
    if ('code' in candidate) {
        return String((candidate as { code?: unknown }).code ?? '');
    }
    return '';
}

function getErrorMessage(candidate: unknown): string {
    if (candidate instanceof Error) return candidate.message;
    if (!candidate || typeof candidate !== 'object') return '';
    if ('message' in candidate) {
        return String((candidate as { message?: unknown }).message ?? '');
    }
    return '';
}

function isSchemaCompatibilityError(error: unknown): boolean {
    const stack = [error];

    while (stack.length > 0) {
        const current = stack.pop();
        if (!current) continue;

        const code = getErrorCode(current);
        if (code === '42P01' || code === '42703') {
            return true;
        }

        const message = getErrorMessage(current).toLowerCase();
        if (
            message.includes('relation') &&
            message.includes('does not exist') &&
            message.includes('page_seo_overrides')
        ) {
            return true;
        }

        if (
            current &&
            typeof current === 'object' &&
            'cause' in current &&
            (current as { cause?: unknown }).cause
        ) {
            stack.push((current as { cause?: unknown }).cause);
        }
    }

    return false;
}

/**
 * Shared cache tag used by `unstable_cache` entries keyed to page SEO data.
 * Mutators (`savePageSeoOverride`, `deletePageSeoOverride`) revalidate this
 * tag automatically — callers do not need to revalidate manually.
 */
export const PAGE_SEO_CACHE_TAG = 'page-seo-overrides';

function invalidatePageSeoCache(pageKey: PageSeoKey): void {
    revalidateTag(PAGE_SEO_CACHE_TAG, { expire: 0 });
    revalidateTag(`${PAGE_SEO_CACHE_TAG}:${pageKey}`, { expire: 0 });
    for (const locale of PAGE_SEO_LOCALES) {
        try {
            revalidatePath(`/${locale}/${pageKey === 'home' ? '' : pageKey}`, 'page');
        } catch {
            /* noop — revalidatePath throws for unresolvable dynamic routes */
        }
    }
}

function rowToOverride(
    row: typeof pageSeoOverrides.$inferSelect,
    pageKey: PageSeoKey,
    locale: PageSeoLocale
): PageSeoOverride {
    return normalizePageSeoOverride(row, { pageKey, locale });
}

async function loadPageSeoOverrideUncached(
    pageKey: PageSeoKey,
    locale: PageSeoLocale
): Promise<PageSeoOverride> {
    try {
        const rows = await db
            .select()
            .from(pageSeoOverrides)
            .where(and(eq(pageSeoOverrides.pageKey, pageKey), eq(pageSeoOverrides.locale, locale)))
            .limit(1);

        if (!rows[0]) return createEmptyPageSeoOverride(pageKey, locale);
        return rowToOverride(rows[0], pageKey, locale);
    } catch (error) {
        if (isSchemaCompatibilityError(error)) {
            if (!hasWarnedAboutSeoOverrideSchemaCompatibility) {
                hasWarnedAboutSeoOverrideSchemaCompatibility = true;
                log.warn('Page SEO override table is unavailable; using fallback metadata', {
                    pageKey,
                    locale,
                    error,
                });
            }
            return createEmptyPageSeoOverride(pageKey, locale);
        }

        log.error('Failed to load page SEO override', { pageKey, locale, error });
        return createEmptyPageSeoOverride(pageKey, locale);
    }
}

/**
 * Server-only loader called from `generateMetadata` in each pillar page.
 * Result is cached with `unstable_cache` keyed by (`pageKey`, `locale`) and
 * invalidated by the `PAGE_SEO_CACHE_TAG` tag.
 */
export async function loadPageSeoOverride(
    pageKey: string,
    locale: string
): Promise<PageSeoOverride> {
    if (!isPageSeoKey(pageKey) || !isPageSeoLocale(locale)) {
        return createEmptyPageSeoOverride(
            (isPageSeoKey(pageKey) ? pageKey : 'home') as PageSeoKey,
            (isPageSeoLocale(locale) ? locale : 'pl') as PageSeoLocale
        );
    }

    const cached = unstable_cache(
        () => loadPageSeoOverrideUncached(pageKey, locale),
        ['page-seo-override', pageKey, locale],
        { tags: [PAGE_SEO_CACHE_TAG, `${PAGE_SEO_CACHE_TAG}:${pageKey}`] }
    );
    return cached();
}

/**
 * List every override row (all pages × all locales). Used by the admin
 * overview panel to render the summary table without hitting per-page
 * endpoints 19×3 times.
 */
export async function listPageSeoOverrides(): Promise<PageSeoOverride[]> {
    try {
        const rows = await db.select().from(pageSeoOverrides);
        return rows
            .filter((r) => isPageSeoKey(r.pageKey) && isPageSeoLocale(r.locale))
            .map((r) => rowToOverride(r, r.pageKey as PageSeoKey, r.locale as PageSeoLocale));
    } catch (error) {
        log.error('Failed to list page SEO overrides', { error });
        return [];
    }
}

/**
 * Upsert a single (pageKey, locale) override. Returns the persisted row.
 * Callers are responsible for invalidating the cache afterwards via
 * `revalidateTag(PAGE_SEO_CACHE_TAG)` + the page's `revalidatePath`.
 */
export async function savePageSeoOverride(
    pageKey: PageSeoKey,
    locale: PageSeoLocale,
    payload: unknown,
    updatedBy: number | null = null
): Promise<PageSeoOverride> {
    const normalized = normalizePageSeoOverride(payload, { pageKey, locale });

    const existing = await db
        .select({ id: pageSeoOverrides.id })
        .from(pageSeoOverrides)
        .where(and(eq(pageSeoOverrides.pageKey, pageKey), eq(pageSeoOverrides.locale, locale)))
        .limit(1);

    const now = new Date();
    const values = {
        pageKey,
        locale,
        titleTag: normalized.titleTag || null,
        metaDescription: normalized.metaDescription || null,
        canonicalUrl: normalized.canonicalUrl || null,
        h1Override: normalized.h1Override || null,
        focusKeywords: normalized.focusKeywords || null,
        metaRobots: normalized.metaRobots || null,
        noindex: normalized.noindex ? 1 : 0,
        ogTitle: normalized.ogTitle || null,
        ogDescription: normalized.ogDescription || null,
        ogImageUrl: normalized.ogImageUrl || null,
        ogImageAlt: normalized.ogImageAlt || null,
        twitterCard: normalized.twitterCard || null,
        twitterTitle: normalized.twitterTitle || null,
        twitterDescription: normalized.twitterDescription || null,
        hreflangOverrides: normalized.hreflangOverrides
            ? safeParseJson(normalized.hreflangOverrides)
            : null,
        schemaMarkup: normalized.schemaMarkup ? safeParseJson(normalized.schemaMarkup) : null,
        breadcrumbsEnabled: normalized.breadcrumbsEnabled ? 1 : 0,
        seoScore: normalized.seoScore ?? null,
        updatedBy,
        updatedAt: now,
    } as const;

    if (existing[0]) {
        await db
            .update(pageSeoOverrides)
            .set(values)
            .where(eq(pageSeoOverrides.id, existing[0].id));
    } else {
        await db.insert(pageSeoOverrides).values(values);
    }

    normalized.updatedAt = now.toISOString();
    normalized.updatedBy = updatedBy;
    invalidatePageSeoCache(pageKey);
    return normalized;
}

/**
 * Delete a single override row (revert the page to its hardcoded fallback).
 */
export async function deletePageSeoOverride(
    pageKey: PageSeoKey,
    locale: PageSeoLocale
): Promise<void> {
    await db
        .delete(pageSeoOverrides)
        .where(and(eq(pageSeoOverrides.pageKey, pageKey), eq(pageSeoOverrides.locale, locale)));
    invalidatePageSeoCache(pageKey);
}

/**
 * Parse a JSON string safely for DB storage — returns the parsed object if
 * valid, else the raw string (so drafts are never lost).
 */
function safeParseJson(raw: string): unknown {
    try {
        return JSON.parse(raw);
    } catch {
        return { __raw: raw };
    }
}
