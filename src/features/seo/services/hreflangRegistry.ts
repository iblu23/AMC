/**
 * Hreflang Registry Service
 * 
 * Centralized management of hreflang alternates for multilingual SEO.
 * Handles cluster management, validation, and automatic synchronization.
 * 
 * @module domains/seo/services/hreflangRegistry
 */

import { db } from '@/db/drizzle';
import { hreflangConfigs, pageSeoOverrides, procedures, staff, news, locations } from '@/db/schema';
import { eq, and, inArray, sql } from 'drizzle-orm';
import { log } from '@/lib/logger';

import type {
    SupportedLocale,
    HreflangEntry,
    HreflangCluster,
    PageType,
} from '../types/seoCommandCenter';

import { SEO_SUPPORTED_LOCALES } from '../types/seoCommandCenter';

// ============================================================================
// Hreflang Registry Service
// ============================================================================

export class HreflangRegistry {
    private readonly allLocales: SupportedLocale[] = Array.from(SEO_SUPPORTED_LOCALES);

    // -------------------------------------------------------------------------
    // Cluster Management
    // -------------------------------------------------------------------------

    async getCluster(pageKey: string): Promise<HreflangCluster | null> {
        try {
            const entries = await db.query.hreflangConfigs.findMany({
                where: eq(hreflangConfigs.pageKey, pageKey),
                orderBy: [hreflangConfigs.locale],
            });

            if (entries.length === 0) {
                return null;
            }

            const mapped = entries.map((e) => this.mapDbToEntry(e));
            const canonical = mapped.find((e) => e.isCanonical) ?? mapped[0];

            const errors: string[] = [];

            // Validate completeness
            const presentLocales = new Set(mapped.map((e) => e.locale));
            const missingLocales = this.allLocales.filter((l) => !presentLocales.has(l));
            if (missingLocales.length > 0) {
                errors.push(`Missing hreflang entries for: ${missingLocales.join(', ')}`);
            }

            // Validate x-default
            const xDefaultCount = mapped.filter((e) => e.isXDefault).length;
            if (xDefaultCount === 0) {
                errors.push('Missing x-default hreflang entry');
            } else if (xDefaultCount > 1) {
                errors.push('Multiple x-default entries found');
            }

            // Validate canonical uniqueness
            const canonicalCount = mapped.filter((e) => e.isCanonical).length;
            if (canonicalCount > 1) {
                errors.push('Multiple canonical entries found');
            }

            return {
                pageKey,
                canonicalLocale: canonical.locale,
                entries: mapped,
                complete: missingLocales.length === 0 && errors.length === 0,
                hasErrors: errors.length > 0,
                errors,
            };
        } catch (e) {
            log.error('Failed to get hreflang cluster', { pageKey, error: e });
            return null;
        }
    }

    async getAllClusters(): Promise<HreflangCluster[]> {
        try {
            const allConfigs = await db.query.hreflangConfigs.findMany({
                orderBy: [hreflangConfigs.pageKey, hreflangConfigs.locale],
            });

            const grouped = this.groupByPageKey(allConfigs);
            const clusters: HreflangCluster[] = [];

            for (const [pageKey, entries] of grouped) {
                const mapped = entries.map((e) => this.mapDbToEntry(e));
                const canonical = mapped.find((e) => e.isCanonical) ?? mapped[0];

                const errors: string[] = [];
                const presentLocales = new Set(mapped.map((e) => e.locale));
                const missingLocales = this.allLocales.filter((l) => !presentLocales.has(l));

                if (missingLocales.length > 0) {
                    errors.push(`Missing locales: ${missingLocales.join(', ')}`);
                }

                const xDefaultCount = mapped.filter((e) => e.isXDefault).length;
                if (xDefaultCount === 0) {
                    errors.push('Missing x-default');
                }

                clusters.push({
                    pageKey,
                    canonicalLocale: canonical.locale,
                    entries: mapped,
                    complete: missingLocales.length === 0 && errors.length === 0,
                    hasErrors: errors.length > 0,
                    errors,
                });
            }

            return clusters;
        } catch (e) {
            log.error('Failed to get all hreflang clusters', { error: e });
            return [];
        }
    }

    // -------------------------------------------------------------------------
    // Entry CRUD
    // -------------------------------------------------------------------------

    async getEntry(pageKey: string, locale: SupportedLocale): Promise<HreflangEntry | null> {
        try {
            const result = await db.query.hreflangConfigs.findFirst({
                where: and(
                    eq(hreflangConfigs.pageKey, pageKey),
                    eq(hreflangConfigs.locale, locale)
                ),
            });

            return result ? this.mapDbToEntry(result) : null;
        } catch (e) {
            log.error('Failed to get hreflang entry', { pageKey, locale, error: e });
            return null;
        }
    }

    async createOrUpdateEntry(
        data: Omit<HreflangEntry, 'id' | 'createdAt' | 'updatedAt'>
    ): Promise<HreflangEntry | null> {
        try {
            const existing = await this.getEntry(data.pageKey, data.locale);
            const now = new Date();

            if (existing) {
                // Update
                const [result] = await db
                    .update(hreflangConfigs)
                    .set({
                        url: data.url,
                        isCanonical: data.isCanonical ? 1 : 0,
                        isXDefault: data.isXDefault ? 1 : 0,
                        alternateLocales: data.alternateLocales,
                        overrides: data.overrides,
                        autoGenerated: data.autoGenerated ? 1 : 0,
                        validated: data.validated ? 1 : 0,
                        updatedAt: now,
                    })
                    .where(eq(hreflangConfigs.id, Number(existing.id)))
                    .returning();

                return result ? this.mapDbToEntry(result) : null;
            } else {
                // Create
                const [result] = await db
                    .insert(hreflangConfigs)
                    .values({
                        pageKey: data.pageKey,
                        locale: data.locale,
                        url: data.url,
                        isCanonical: data.isCanonical ? 1 : 0,
                        isXDefault: data.isXDefault ? 1 : 0,
                        alternateLocales: data.alternateLocales,
                        overrides: data.overrides,
                        autoGenerated: data.autoGenerated ? 1 : 0,
                        validated: data.validated ? 1 : 0,
                        createdAt: now,
                        updatedAt: now,
                    })
                    .returning();

                return result ? this.mapDbToEntry(result) : null;
            }
        } catch (e) {
            log.error('Failed to create/update hreflang entry', { data, error: e });
            return null;
        }
    }

    async deleteEntry(pageKey: string, locale: SupportedLocale): Promise<boolean> {
        try {
            await db
                .delete(hreflangConfigs)
                .where(
                    and(
                        eq(hreflangConfigs.pageKey, pageKey),
                        eq(hreflangConfigs.locale, locale)
                    )
                );
            return true;
        } catch (e) {
            log.error('Failed to delete hreflang entry', { pageKey, locale, error: e });
            return false;
        }
    }

    async deleteCluster(pageKey: string): Promise<boolean> {
        try {
            await db.delete(hreflangConfigs).where(eq(hreflangConfigs.pageKey, pageKey));
            return true;
        } catch (e) {
            log.error('Failed to delete hreflang cluster', { pageKey, error: e });
            return false;
        }
    }

    // -------------------------------------------------------------------------
    // Auto-Generation
    // -------------------------------------------------------------------------

    async autoGenerateCluster(
        pageKey: string,
        baseUrl: string,
        pathPattern: string,
        entityType?: 'procedure' | 'staff' | 'news' | 'service'
    ): Promise<HreflangCluster | null> {
        try {
            // Determine canonical locale based on page key patterns
            const canonicalLocale: SupportedLocale = 'pl';

            // Generate URLs for all locales
            const entries: Omit<HreflangEntry, 'id' | 'createdAt' | 'updatedAt'>[] = [];

            for (const locale of this.allLocales) {
                const localizedPath = this.localizePath(pathPattern, locale, entityType);
                const url = `${baseUrl}/${locale}${localizedPath}`;

                entries.push({
                    pageKey,
                    locale,
                    url,
                    isCanonical: locale === canonicalLocale,
                    isXDefault: locale === canonicalLocale,
                    alternateLocales: this.allLocales.filter((l) => l !== locale),
                    overrides: {},
                    autoGenerated: true,
                    validated: true,
                });
            }

            // Save all entries
            for (const entry of entries) {
                await this.createOrUpdateEntry(entry);
            }

            return this.getCluster(pageKey);
        } catch (e) {
            log.error('Failed to auto-generate hreflang cluster', { pageKey, error: e });
            return null;
        }
    }

    private localizePath(
        pattern: string,
        locale: SupportedLocale,
        entityType?: 'procedure' | 'staff' | 'news' | 'service'
    ): string {
        // Apply locale-specific path mappings
        const mappings: Record<SupportedLocale, Record<string, string>> = {
            pl: {
                '/procedures': '/zabiegi',
                '/team': '/zespol',
                '/news': '/aktualnosci',
                '/patients': '/dla-pacjentow',
            },
            en: {
                '/zabiegi': '/procedures',
                '/zespol': '/team',
                '/aktualnosci': '/news',
                '/dla-pacjentow': '/patients',
            },
            de: {
                '/zabiegi': '/procedures',
                '/zespol': '/team',
                '/aktualnosci': '/news',
                '/dla-pacjentow': '/patients',
            },
        };

        let path = pattern;
        const localeMappings = mappings[locale];

        // Apply mappings
        for (const [from, to] of Object.entries(localeMappings)) {
            if (path.startsWith(from)) {
                path = to + path.slice(from.length);
                break;
            }
        }

        return path;
    }

    // -------------------------------------------------------------------------
    // Validation
    // -------------------------------------------------------------------------

    async validateCluster(pageKey: string): Promise<{
        valid: boolean;
        errors: string[];
        warnings: string[];
    }> {
        const errors: string[] = [];
        const warnings: string[] = [];

        try {
            const entries = await db.query.hreflangConfigs.findMany({
                where: eq(hreflangConfigs.pageKey, pageKey),
            });

            if (entries.length === 0) {
                return { valid: false, errors: ['No hreflang entries found'], warnings: [] };
            }

            // Check all locales present
            const presentLocales = new Set(entries.map((e) => e.locale));
            const missingLocales = this.allLocales.filter((l) => !presentLocales.has(l));
            if (missingLocales.length > 0) {
                errors.push(`Missing hreflang entries for: ${missingLocales.join(', ')}`);
            }

            // Check x-default
            const xDefaultEntries = entries.filter((e) => e.isXDefault);
            if (xDefaultEntries.length === 0) {
                errors.push('Missing x-default hreflang entry');
            } else if (xDefaultEntries.length > 1) {
                errors.push('Multiple x-default entries found');
            }

            // Check canonical
            const canonicalEntries = entries.filter((e) => e.isCanonical);
            if (canonicalEntries.length === 0) {
                warnings.push('No canonical entry marked');
            } else if (canonicalEntries.length > 1) {
                errors.push('Multiple canonical entries found');
            }

            // Validate URLs
            for (const entry of entries) {
                try {
                    new URL(entry.url);
                } catch {
                    errors.push(`Invalid URL for ${entry.locale}: ${entry.url}`);
                }

                // Check for self-referential
                if (!(entry.alternateLocales as string[] | null)?.includes(entry.locale)) {
                    warnings.push(`${entry.locale} missing self-referential hreflang`);
                }
            }

            // Check for reciprocal links (simplified)
            // In a full implementation, we'd verify that alternate pages link back

            return {
                valid: errors.length === 0,
                errors,
                warnings,
            };
        } catch (e) {
            log.error('Failed to validate hreflang cluster', { pageKey, error: e });
            return { valid: false, errors: ['Validation error'], warnings: [] };
        }
    }

    // -------------------------------------------------------------------------
    // Sync Operations
    // -------------------------------------------------------------------------

    async syncWithEntitySlugs(
        entityType: 'procedure' | 'staff' | 'news',
        baseUrl: string
    ): Promise<{
        created: number;
        updated: number;
        errors: string[];
    }> {
        const result = { created: 0, updated: 0, errors: [] as string[] };

        try {
            // Get all entities based on type
            let entities: Array<{ slug: string | null; id: number }> = [];

            switch (entityType) {
                case 'procedure':
                    entities = await db.query.procedures.findMany({
                        columns: { slug: true, id: true },
                    });
                    break;
                case 'staff':
                    entities = await db.query.staff.findMany({
                        columns: { slug: true, id: true },
                    });
                    break;
                case 'news':
                    entities = await db.query.news.findMany({
                        columns: { slug: true, id: true },
                    });
                    break;
            }

            const pathPrefix = entityType === 'procedure'
                ? '/zabiegi'
                : entityType === 'staff'
                    ? '/zespol'
                    : '/aktualnosci';

            for (const entity of entities) {
                if (!entity.slug) continue;

                const pageKey = `${entityType}:${entity.id}`;
                const existingCluster = await this.getCluster(pageKey);

                if (!existingCluster) {
                    // Create new cluster
                    const cluster = await this.autoGenerateCluster(
                        pageKey,
                        baseUrl,
                        `${pathPrefix}/${entity.slug}`,
                        entityType
                    );
                    if (cluster) {
                        result.created++;
                    } else {
                        result.errors.push(`Failed to create cluster for ${pageKey}`);
                    }
                } else {
                    // Check if URLs need updating
                    const needsUpdate = existingCluster.entries.some((entry) => {
                        const expectedPath = this.localizePath(
                            `${pathPrefix}/${entity.slug}`,
                            entry.locale,
                            entityType
                        );
                        return !entry.url.includes(expectedPath);
                    });

                    if (needsUpdate) {
                        const updated = await this.autoGenerateCluster(
                            pageKey,
                            baseUrl,
                            `${pathPrefix}/${entity.slug}`,
                            entityType
                        );
                        if (updated) {
                            result.updated++;
                        } else {
                            result.errors.push(`Failed to update cluster for ${pageKey}`);
                        }
                    }
                }
            }

            return result;
        } catch (e) {
            log.error('Failed to sync hreflang with entities', { entityType, error: e });
            result.errors.push(String(e));
            return result;
        }
    }

    // -------------------------------------------------------------------------
    // Statistics
    // -------------------------------------------------------------------------

    async getStats(): Promise<{
        totalClusters: number;
        completeClusters: number;
        totalEntries: number;
        autoGenerated: number;
        withErrors: number;
        missingXDefault: number;
        missingAlternates: number;
    }> {
        try {
            const all = await db.query.hreflangConfigs.findMany();
            const clusters = this.groupByPageKey(all);

            let completeClusters = 0;
            let withErrors = 0;
            let missingXDefault = 0;
            let missingAlternates = 0;

            for (const [, entries] of clusters) {
                const hasAllLocales = entries.length === this.allLocales.length;
                const hasXDefault = entries.some((e) => e.isXDefault);
                const allHaveAlternates = entries.every(
                    (e) => (e.alternateLocales as unknown[] | null)?.length === this.allLocales.length - 1
                );

                if (hasAllLocales && hasXDefault && allHaveAlternates) {
                    completeClusters++;
                } else {
                    withErrors++;
                }

                if (!hasXDefault) missingXDefault++;
                if (!allHaveAlternates) missingAlternates++;
            }

            return {
                totalClusters: clusters.size,
                completeClusters,
                totalEntries: all.length,
                autoGenerated: all.filter((e) => e.autoGenerated).length,
                withErrors,
                missingXDefault,
                missingAlternates,
            };
        } catch (e) {
            log.error('Failed to get hreflang stats', { error: e });
            return {
                totalClusters: 0,
                completeClusters: 0,
                totalEntries: 0,
                autoGenerated: 0,
                withErrors: 0,
                missingXDefault: 0,
                missingAlternates: 0,
            };
        }
    }

    // -------------------------------------------------------------------------
    // Helpers
    // -------------------------------------------------------------------------

    private mapDbToEntry(dbEntry: typeof hreflangConfigs.$inferSelect): HreflangEntry {
        return {
            id: String(dbEntry.id),
            pageKey: dbEntry.pageKey,
            locale: dbEntry.locale as SupportedLocale,
            url: dbEntry.url,
            isCanonical: dbEntry.isCanonical === 1,
            isXDefault: dbEntry.isXDefault === 1,
            alternateLocales: (dbEntry.alternateLocales ?? []) as SupportedLocale[],
            overrides: (dbEntry.overrides ?? {}) as Partial<Record<SupportedLocale, string>>,
            autoGenerated: dbEntry.autoGenerated === 1,
            validated: dbEntry.validated === 1,
            lastValidatedAt: dbEntry.lastValidatedAt?.toISOString() ?? undefined,
            createdAt: dbEntry.createdAt.toISOString(),
            updatedAt: dbEntry.updatedAt.toISOString(),
        };
    }

    private groupByPageKey<T extends { pageKey: string }>(items: T[]): Map<string, T[]> {
        const grouped = new Map<string, T[]>();
        for (const item of items) {
            const existing = grouped.get(item.pageKey) ?? [];
            existing.push(item);
            grouped.set(item.pageKey, existing);
        }
        return grouped;
    }
}

// Singleton instance
export const hreflangRegistry = new HreflangRegistry();
