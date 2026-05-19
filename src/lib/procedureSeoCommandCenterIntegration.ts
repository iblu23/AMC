/**
 * Procedure SEO Command Center Integration
 *
 * Bridges procedure_seo_metadata with page_seo_overrides to make
 * Command Center v3 the single source of truth for all SEO data.
 *
 * This enables:
 * - Procedures to appear in Command Center v3 page list
 * - Superadmin override of procedure SEO from Command Center
 * - Unified SEO management across all content types
 *
 * @module
 */

import { and, eq } from 'drizzle-orm';
import { db } from '@/db/drizzle';
import { pageSeoOverrides, procedureSeoMetadata, procedures } from '@/db/schema';
import { log } from '@/lib/logger';
import type { PageSeoOverride } from './pageSeoOverrides';
import type { SupportedLocale } from '@/features/seo/types/seoCommandCenter';

export interface ProcedureSeoEntry {
    id: number;
    procedureId: number;
    slug: string;
    name: string;
    category: string | null;
    locale: SupportedLocale;
    // SEO fields
    metaTitle: string | null;
    metaDescription: string | null;
    seoKeywords: string | null;
    canonicalUrl: string | null;
    ogTitle: string | null;
    ogDescription: string | null;
    ogImageUrl: string | null;
    ogImageAlt: string | null;
    imageAlt: string | null;
    seoScore: number | null;
    schemaMarkup: unknown | null;
    // Command Center override fields
    hasCommandCenterOverride: boolean;
    commandCenterOverride: PageSeoOverride | null;
    updatedAt: Date | null;
}

/**
 * Get all procedures with their SEO data merged with Command Center overrides.
 * This is the single source of truth for procedure SEO.
 */
export async function getAllProcedureSeoEntries(
    locale: SupportedLocale = 'pl'
): Promise<ProcedureSeoEntry[]> {
    try {
        // Get all procedures with their SEO metadata
        const rows = await db
            .select({
                procedureId: procedures.id,
                slug: procedures.slug,
                name: procedures.name,
                category: procedures.category,
                metaTitle: procedureSeoMetadata.metaTitle,
                metaDescription: procedureSeoMetadata.metaDescription,
                seoKeywords: procedureSeoMetadata.seoKeywords,
                canonicalUrl: procedureSeoMetadata.canonicalUrl,
                ogTitle: procedureSeoMetadata.ogTitle,
                ogDescription: procedureSeoMetadata.ogDescription,
                ogImageUrl: procedureSeoMetadata.ogImageUrl,
                ogImageAlt: procedureSeoMetadata.ogImageAlt,
                imageAlt: procedureSeoMetadata.imageAlt,
                seoScore: procedureSeoMetadata.seoScore,
                seoData: procedureSeoMetadata.seoData,
                updatedAt: procedureSeoMetadata.updatedAt,
            })
            .from(procedures)
            .leftJoin(
                procedureSeoMetadata,
                eq(procedures.id, procedureSeoMetadata.procedureId)
            )
            .where(eq(procedures.isActive, 1));

        // Get Command Center overrides for procedures
        const procedurePageKeys = rows.map((r) => `procedure:${r.slug}`);

        const overrides = await db
            .select()
            .from(pageSeoOverrides)
            .where(
                and(
                    eq(pageSeoOverrides.locale, locale),
                    // Use inArray if available, otherwise filter in memory
                )
            );

        const overrideMap = new Map(
            overrides
                .filter((o) => o.pageKey.startsWith('procedure:'))
                .map((o) => [o.pageKey, o])
        );

        return rows.map((row) => {
            const pageKey = `procedure:${row.slug}`;
            const commandCenterOverride = overrideMap.get(pageKey);

            return {
                id: row.procedureId,
                procedureId: row.procedureId,
                slug: row.slug,
                name: row.name,
                category: row.category,
                locale,
                metaTitle: row.metaTitle,
                metaDescription: row.metaDescription,
                seoKeywords: row.seoKeywords,
                canonicalUrl: row.canonicalUrl,
                ogTitle: row.ogTitle,
                ogDescription: row.ogDescription,
                ogImageUrl: row.ogImageUrl,
                ogImageAlt: row.ogImageAlt,
                imageAlt: row.imageAlt,
                seoScore: row.seoScore,
                schemaMarkup: row.seoData,
                hasCommandCenterOverride: !!commandCenterOverride,
                commandCenterOverride: commandCenterOverride
                    ? (normalizeOverride(commandCenterOverride, pageKey, locale) as PageSeoOverride)
                    : null,
                updatedAt: row.updatedAt,
            };
        });
    } catch (error) {
        log.error('Failed to get procedure SEO entries', { error, locale });
        return [];
    }
}

/**
 * Get a single procedure's SEO data with Command Center override applied.
 * Command Center override takes precedence (single source of truth).
 */
export async function getProcedureSeoEntry(
    slug: string,
    locale: SupportedLocale = 'pl'
): Promise<ProcedureSeoEntry | null> {
    try {
        const pageKey = `procedure:${slug}`;

        // Get procedure base data
        const [procedure] = await db
            .select({
                id: procedures.id,
                slug: procedures.slug,
                name: procedures.name,
                category: procedures.category,
            })
            .from(procedures)
            .where(eq(procedures.slug, slug))
            .limit(1);

        if (!procedure) return null;

        // Get procedure SEO metadata
        const [seoMetadata] = await db
            .select()
            .from(procedureSeoMetadata)
            .where(eq(procedureSeoMetadata.procedureId, procedure.id))
            .limit(1);

        // Get Command Center override (single source of truth)
        const [override] = await db
            .select()
            .from(pageSeoOverrides)
            .where(
                and(
                    eq(pageSeoOverrides.pageKey, pageKey),
                    eq(pageSeoOverrides.locale, locale)
                )
            )
            .limit(1);

        return {
            id: procedure.id,
            procedureId: procedure.id,
            slug: procedure.slug,
            name: procedure.name,
            category: procedure.category,
            locale,
            metaTitle: seoMetadata?.metaTitle ?? null,
            metaDescription: seoMetadata?.metaDescription ?? null,
            seoKeywords: seoMetadata?.seoKeywords ?? null,
            canonicalUrl: seoMetadata?.canonicalUrl ?? null,
            ogTitle: seoMetadata?.ogTitle ?? null,
            ogDescription: seoMetadata?.ogDescription ?? null,
            ogImageUrl: seoMetadata?.ogImageUrl ?? null,
            ogImageAlt: seoMetadata?.ogImageAlt ?? null,
            imageAlt: seoMetadata?.imageAlt ?? null,
            seoScore: seoMetadata?.seoScore ?? null,
            schemaMarkup: seoMetadata?.seoData ?? null,
            hasCommandCenterOverride: !!override,
            commandCenterOverride: override
                ? (normalizeOverride(override, pageKey, locale) as PageSeoOverride)
                : null,
            updatedAt: seoMetadata?.updatedAt ?? null,
        };
    } catch (error) {
        log.error('Failed to get procedure SEO entry', { error, slug, locale });
        return null;
    }
}

/**
 * Input type for Command Center override that supports both flat and nested API formats
 */
interface CommandCenterOverrideInput {
    // Flat format (direct fields)
    titleTag?: string;
    metaDescription?: string;
    focusKeywords?: string;
    canonicalUrl?: string;
    metaRobots?: string;
    h1Override?: string;
    noindex?: boolean;
    ogTitle?: string;
    ogDescription?: string;
    ogImageUrl?: string;
    ogImageAlt?: string;
    twitterCard?: string;
    twitterTitle?: string;
    twitterDescription?: string;
    hreflangOverrides?: unknown;
    schemaIds?: unknown;
    breadcrumbsEnabled?: boolean;
    seoScore?: number | null;
    // Nested API format
    core?: {
        titleTag?: string;
        metaDescription?: string;
        focusKeywords?: string[];
        canonicalUrl?: string;
        metaRobots?: string;
        h1Override?: string;
    };
    openGraph?: {
        ogTitle?: string;
        ogDescription?: string;
        ogImageUrl?: string;
        ogImageAlt?: string;
    };
    twitter?: {
        twitterCard?: string;
        twitterTitle?: string;
        twitterDescription?: string;
    };
}

/**
 * Save a Command Center override for a procedure.
 * This makes Command Center v3 the single source of truth.
 */
export async function saveProcedureCommandCenterOverride(
    slug: string,
    locale: SupportedLocale,
    overrideData: CommandCenterOverrideInput,
    adminId?: number
): Promise<{ success: boolean; error?: string }> {
    try {
        const pageKey = `procedure:${slug}`;

        // Upsert the override in page_seo_overrides
        const existing = await db
            .select()
            .from(pageSeoOverrides)
            .where(
                and(
                    eq(pageSeoOverrides.pageKey, pageKey),
                    eq(pageSeoOverrides.locale, locale)
                )
            )
            .limit(1);

        const now = new Date();
        const data = {
            pageKey,
            locale,
            titleTag: overrideData.titleTag ?? overrideData.core?.titleTag ?? null,
            metaDescription: overrideData.metaDescription ?? overrideData.core?.metaDescription ?? null,
            focusKeywords: overrideData.focusKeywords ?? overrideData.core?.focusKeywords?.join(', ') ?? null,
            canonicalUrl: overrideData.canonicalUrl ?? overrideData.core?.canonicalUrl ?? null,
            metaRobots: overrideData.metaRobots ?? overrideData.core?.metaRobots ?? 'index, follow',
            h1Override: overrideData.h1Override ?? overrideData.core?.h1Override ?? null,
            noindex: overrideData.noindex || overrideData.core?.metaRobots?.includes('noindex') ? 1 : 0,
            ogTitle: overrideData.ogTitle ?? overrideData.openGraph?.ogTitle ?? null,
            ogDescription: overrideData.ogDescription ?? overrideData.openGraph?.ogDescription ?? null,
            ogImageUrl: overrideData.ogImageUrl ?? overrideData.openGraph?.ogImageUrl ?? null,
            ogImageAlt: overrideData.ogImageAlt ?? overrideData.openGraph?.ogImageAlt ?? null,
            twitterCard: overrideData.twitterCard ?? overrideData.twitter?.twitterCard ?? 'summary_large_image',
            twitterTitle: overrideData.twitterTitle ?? overrideData.twitter?.twitterTitle ?? null,
            twitterDescription: overrideData.twitterDescription ?? overrideData.twitter?.twitterDescription ?? null,
            hreflangOverrides: overrideData.hreflangOverrides ?? null,
            schemaIds: overrideData.schemaIds ?? null,
            breadcrumbsEnabled: overrideData.breadcrumbsEnabled ? 1 : 0,
            seoScore: overrideData.seoScore ?? null,
            updatedAt: now,
            updatedBy: adminId ?? null,
        };

        if (existing.length > 0) {
            await db
                .update(pageSeoOverrides)
                .set(data)
                .where(eq(pageSeoOverrides.id, existing[0].id));
        } else {
            await db.insert(pageSeoOverrides).values({
                ...data,
                createdAt: now,
            });
        }

        log.info('Procedure SEO override saved from Command Center', {
            pageKey,
            locale,
            adminId,
        });

        return { success: true };
    } catch (error) {
        log.error('Failed to save procedure SEO override', { error, slug, locale });
        return { success: false, error: 'Failed to save override' };
    }
}

/**
 * Sync all procedure SEO data to Command Center v3 format.
 * This is a one-time migration or batch sync utility.
 */
export async function syncAllProcedureSeoToCommandCenter(
    locale: SupportedLocale = 'pl',
    adminId?: number
): Promise<{ synced: number; errors: number }> {
    try {
        const procedures = await getAllProcedureSeoEntries(locale);
        let synced = 0;
        let errors = 0;

        for (const proc of procedures) {
            // Only sync if there's no existing override (preserve superadmin overrides)
            if (!proc.hasCommandCenterOverride) {
                const result = await saveProcedureCommandCenterOverride(
                    proc.slug,
                    locale,
                    {
                        titleTag: proc.metaTitle ?? undefined,
                        metaDescription: proc.metaDescription ?? undefined,
                        focusKeywords: proc.seoKeywords ?? undefined,
                        canonicalUrl: proc.canonicalUrl ?? undefined,
                        ogTitle: proc.ogTitle ?? undefined,
                        ogDescription: proc.ogDescription ?? undefined,
                        ogImageUrl: proc.ogImageUrl ?? undefined,
                        ogImageAlt: proc.ogImageAlt ?? undefined,
                        seoScore: proc.seoScore ?? undefined,
                    },
                    adminId
                );

                if (result.success) {
                    synced++;
                } else {
                    errors++;
                }
            }
        }

        log.info('Procedure SEO sync completed', { synced, errors, locale });
        return { synced, errors };
    } catch (error) {
        log.error('Failed to sync procedure SEO', { error, locale });
        return { synced: 0, errors: 1 };
    }
}

/**
 * Check if a page key is a procedure page.
 */
export function isProcedurePageKey(pageKey: string): boolean {
    return pageKey.startsWith('procedure:');
}

/**
 * Extract procedure slug from page key.
 */
export function getProcedureSlugFromPageKey(pageKey: string): string | null {
    if (!isProcedurePageKey(pageKey)) return null;
    return pageKey.replace('procedure:', '');
}

/**
 * Helper to normalize database row to PageSeoOverride shape
 */
function normalizeOverride(
    row: typeof pageSeoOverrides.$inferSelect,
    pageKey: string,
    locale: string
): Partial<PageSeoOverride> {
    return {
        pageKey: pageKey as any,
        locale: locale as any,
        titleTag: row.titleTag ?? '',
        metaDescription: row.metaDescription ?? '',
        focusKeywords: row.focusKeywords ?? '',
        canonicalUrl: row.canonicalUrl ?? '',
        h1Override: row.h1Override ?? '',
        metaRobots: row.metaRobots ?? 'index, follow',
        noindex: row.noindex === 1,
        ogTitle: row.ogTitle ?? '',
        ogDescription: row.ogDescription ?? '',
        ogImageUrl: row.ogImageUrl ?? '',
        ogImageAlt: row.ogImageAlt ?? '',
        twitterCard: row.twitterCard ?? 'summary_large_image',
        twitterTitle: row.twitterTitle ?? '',
        twitterDescription: row.twitterDescription ?? '',
        hreflangOverrides: typeof row.hreflangOverrides === 'string' ? row.hreflangOverrides : JSON.stringify(row.hreflangOverrides ?? {}),
        schemaMarkup: typeof row.schemaMarkup === 'string' ? row.schemaMarkup : JSON.stringify(row.schemaMarkup ?? {}),
        breadcrumbsEnabled: row.breadcrumbsEnabled === 1,
        seoScore: row.seoScore ?? null,
        updatedAt: row.updatedAt?.toISOString() ?? null,
        updatedBy: row.updatedBy ?? null,
    };
}

export type { PageSeoOverride };
