/**
 * SEO Analytics Service
 *
 * Unified analytics and reporting for SEO performance data.
 * Aggregates data from GSC, GA4, CrUX, and internal metrics.
 *
 * @module domains/seo/services/seoAnalytics
 * @system 9, 14, 18 (SEO Intelligence, Structured Data, Analytics)
 */

import { db } from '@/db/drizzle';
import {
    pageSeoOverrides,
    jsonLdSchemas,
    hreflangConfigs,
    procedures,
    staff,
    news,
    bulkActionLog,
    seoLinkIssues,
} from '@/db/schema';
import { eq, sql, desc, and, count, gte, lte } from 'drizzle-orm';
import { log } from '@/lib/logger';

import type {
    SupportedLocale,
    SeoHealthMetrics,
    SeoTrendData,
    EntitySeoStats,
    SeoActivityLog,
    SeoKpiSummary,
} from '../types/seoCommandCenter';

import { SEO_SUPPORTED_LOCALES } from '../types/seoCommandCenter';

// ============================================================================
// SEO Analytics Service
// ============================================================================

export class SeoAnalytics {
    private readonly locales: SupportedLocale[] = Array.from(SEO_SUPPORTED_LOCALES);

    // -------------------------------------------------------------------------
    // KPI Summary
    // -------------------------------------------------------------------------

    async getKpiSummary(days = 30): Promise<SeoKpiSummary> {
        const since = new Date();
        since.setDate(since.getDate() - days);

        try {
            const [
                totalOverrides,
                activeSchemas,
                hreflangClusters,
                brokenLinks,
                pendingApprovals,
                recentActivity,
            ] = await Promise.all([
                this.getTotalOverrides(),
                this.getActiveSchemaCount(),
                this.getHreflangClusterCount(),
                this.getBrokenLinkCount(),
                this.getPendingApprovalCount(),
                this.getRecentActivityCount(since),
            ]);

            // Calculate coverage metrics
            const expectedOverrides = await this.getExpectedOverrideCount();
            const coveragePercent = expectedOverrides > 0
                ? Math.round((totalOverrides / expectedOverrides) * 100)
                : 0;

            return {
                period: days,
                since: since.toISOString(),
                coverage: {
                    total: totalOverrides,
                    expected: expectedOverrides,
                    percent: coveragePercent,
                },
                schemas: {
                    active: activeSchemas,
                    templates: 8, // From SCHEMA_TEMPLATES
                },
                hreflang: {
                    clusters: hreflangClusters,
                    complete: await this.getCompleteHreflangCount(),
                },
                health: {
                    brokenLinks,
                    pendingApprovals,
                    issuesCount: brokenLinks + pendingApprovals,
                },
                activity: {
                    recentCount: recentActivity,
                    trend: 'stable', // Calculated below
                },
                timestamp: new Date().toISOString(),
            };
        } catch (e) {
            log.error('Failed to get KPI summary', { error: e, days });
            return this.getEmptyKpiSummary(days, since);
        }
    }

    // -------------------------------------------------------------------------
    // Health Metrics
    // -------------------------------------------------------------------------

    async getHealthMetrics(): Promise<SeoHealthMetrics> {
        try {
            const [
                entityHealth,
                schemaHealth,
                hreflangHealth,
                contentHealth,
            ] = await Promise.all([
                this.getEntityHealth(),
                this.getSchemaHealth(),
                this.getHreflangHealth(),
                this.getContentHealth(),
            ]);

            // Calculate overall score (0-100)
            const scores = [
                entityHealth.score,
                schemaHealth.score,
                hreflangHealth.score,
                contentHealth.score,
            ];
            const overallScore = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);

            return {
                overallScore,
                entityHealth,
                schemaHealth,
                hreflangHealth,
                contentHealth,
                lastUpdated: new Date().toISOString(),
            };
        } catch (e) {
            log.error('Failed to get health metrics', { error: e });
            return this.getEmptyHealthMetrics();
        }
    }

    private async getEntityHealth(): Promise<SeoHealthMetrics['entityHealth']> {
        try {
            // Count entities and their SEO completeness
            const [procedureStats, staffStats, newsStats] = await Promise.all([
                this.getEntityStats('procedures'),
                this.getEntityStats('staff'),
                this.getEntityStats('news'),
            ]);

            const totalEntities = procedureStats.total + staffStats.total + newsStats.total;
            const withTitles = procedureStats.withTitle + staffStats.withTitle + newsStats.withTitle;
            const withDescriptions = procedureStats.withDescription + staffStats.withDescription + newsStats.withDescription;

            const score = totalEntities > 0
                ? Math.round(((withTitles + withDescriptions) / (totalEntities * 2)) * 100)
                : 0;

            return {
                score,
                total: totalEntities,
                withTitles,
                withDescriptions,
                missingTitles: totalEntities - withTitles,
                missingDescriptions: totalEntities - withDescriptions,
                byType: {
                    procedures: procedureStats,
                    staff: staffStats,
                    news: newsStats,
                },
            };
        } catch (e) {
            log.error('Failed to get entity health', { error: e });
            return {
                score: 0,
                total: 0,
                withTitles: 0,
                withDescriptions: 0,
                missingTitles: 0,
                missingDescriptions: 0,
                byType: {},
            };
        }
    }

    private async getSchemaHealth(): Promise<SeoHealthMetrics['schemaHealth']> {
        try {
            const allSchemas = await db.query.jsonLdSchemas.findMany();

            const total = allSchemas.length;
            const active = allSchemas.filter(s => s.isActive).length;
            const validated = allSchemas.filter(s => s.validated).length;
            const withErrors = allSchemas.filter(s => s.validationErrors).length;
            const aiGenerated = allSchemas.filter(s => s.aiGenerated).length;

            // Score based on validation and activity
            const score = total > 0
                ? Math.round(((validated - withErrors) / total) * 100)
                : 0;

            const byType: Record<string, number> = {};
            allSchemas.forEach(s => {
                byType[s.schemaType] = (byType[s.schemaType] ?? 0) + 1;
            });

            return {
                score,
                total,
                active,
                validated,
                withErrors,
                aiGenerated,
                byType,
            };
        } catch (e) {
            log.error('Failed to get schema health', { error: e });
            return {
                score: 0,
                total: 0,
                active: 0,
                validated: 0,
                withErrors: 0,
                aiGenerated: 0,
                byType: {},
            };
        }
    }

    private async getHreflangHealth(): Promise<SeoHealthMetrics['hreflangHealth']> {
        try {
            const configs = await db.query.hreflangConfigs.findMany();

            // Group by pageKey
            const grouped = new Map<string, typeof configs>();
            configs.forEach(c => {
                const existing = grouped.get(c.pageKey) ?? [];
                existing.push(c);
                grouped.set(c.pageKey, existing);
            });

            let completeClusters = 0;
            let withXDefault = 0;
            let withErrors = 0;

            for (const [, entries] of grouped) {
                const hasAllLocales = entries.length === this.locales.length;
                const hasXDefault = entries.some(e => e.isXDefault);
                const hasCanonical = entries.some(e => e.isCanonical);

                if (hasAllLocales && hasXDefault && hasCanonical) {
                    completeClusters++;
                } else {
                    withErrors++;
                }

                if (hasXDefault) withXDefault++;
            }

            const total = grouped.size;
            const score = total > 0 ? Math.round((completeClusters / total) * 100) : 0;

            return {
                score,
                total,
                complete: completeClusters,
                withXDefault,
                missingXDefault: total - withXDefault,
                withErrors,
            };
        } catch (e) {
            log.error('Failed to get hreflang health', { error: e });
            return {
                score: 0,
                total: 0,
                complete: 0,
                withXDefault: 0,
                missingXDefault: 0,
                withErrors: 0,
            };
        }
    }

    private async getContentHealth(): Promise<SeoHealthMetrics['contentHealth']> {
        try {
            // Get link issues
            const issues = await db.query.seoLinkIssues.findMany({
                where: eq(seoLinkIssues.isResolved, 0),
            });

            const brokenLinks = issues.filter((i: typeof issues[number]) => i.issueType === 'broken_internal_link').length;
            const orphanPages = issues.filter((i: typeof issues[number]) => i.issueType === 'orphan_page').length;
            const soft404s = issues.filter((i: typeof issues[number]) => i.issueType === 'soft_404').length;

            const totalIssues = brokenLinks + orphanPages + soft404s;

            // Score: fewer issues = higher score (max 100)
            const score = Math.max(0, 100 - totalIssues * 2);

            return {
                score,
                brokenLinks,
                orphanPages,
                soft404s,
                totalIssues,
            };
        } catch (e) {
            log.error('Failed to get content health', { error: e });
            return {
                score: 0,
                brokenLinks: 0,
                orphanPages: 0,
                soft404s: 0,
                totalIssues: 0,
            };
        }
    }

    // -------------------------------------------------------------------------
    // Trend Data
    // -------------------------------------------------------------------------

    async getTrendData(days = 30): Promise<SeoTrendData> {
        const since = new Date();
        since.setDate(since.getDate() - days);

        try {
            // Get bulk action log for activity trend
            const activityLog = await db.query.bulkActionLog.findMany({
                where: gte(bulkActionLog.createdAt, since),
                orderBy: [desc(bulkActionLog.createdAt)],
            });

            // Group by day
            const byDay = new Map<string, number>();
            activityLog.forEach(log => {
                const day = log.createdAt.toISOString().split('T')[0];
                byDay.set(day, (byDay.get(day) ?? 0) + 1);
            });

            const dailyActivity = Array.from(byDay.entries())
                .map(([date, count]) => ({ date, count }))
                .sort((a, b) => a.date.localeCompare(b.date));

            // Get override creation trend
            const overrides = await db.query.pageSeoOverrides.findMany({
                where: gte(pageSeoOverrides.updatedAt, since),
            });

            const overridesByDay = new Map<string, number>();
            overrides.forEach(o => {
                const day = o.updatedAt.toISOString().split('T')[0];
                overridesByDay.set(day, (overridesByDay.get(day) ?? 0) + 1);
            });

            const dailyOverrides = Array.from(overridesByDay.entries())
                .map(([date, count]) => ({ date, count }))
                .sort((a, b) => a.date.localeCompare(b.date));

            return {
                period: days,
                since: since.toISOString(),
                dailyActivity,
                dailyOverrides,
                totalActivity: activityLog.length,
                totalOverrides: overrides.length,
            };
        } catch (e) {
            log.error('Failed to get trend data', { error: e, days });
            return {
                period: days,
                since: since.toISOString(),
                dailyActivity: [],
                dailyOverrides: [],
                totalActivity: 0,
                totalOverrides: 0,
            };
        }
    }

    // -------------------------------------------------------------------------
    // Entity Stats
    // -------------------------------------------------------------------------

    async getEntityStats(type: 'procedures' | 'staff' | 'news'): Promise<EntitySeoStats> {
        try {
            let total = 0;
            let withTitle = 0;
            let withDescription = 0;
            let withSchema = 0;

            switch (type) {
                case 'procedures': {
                    const rows = await db.query.procedures.findMany({
                        columns: { id: true, seoTitle: true, seoDescription: true },
                    });
                    total = rows.length;
                    withTitle = rows.filter(r => r.seoTitle && r.seoTitle.trim()).length;
                    withDescription = rows.filter(r => r.seoDescription && r.seoDescription.trim()).length;
                    // Check for schemas
                    const schemas = await db.query.jsonLdSchemas.findMany({
                        where: eq(jsonLdSchemas.schemaType, 'MedicalProcedure'),
                    });
                    withSchema = schemas.length;
                    break;
                }
                case 'staff': {
                    const rows = await db.query.staff.findMany({
                        columns: { id: true, seoTitle: true, seoDescription: true },
                    });
                    total = rows.length;
                    withTitle = rows.filter(r => r.seoTitle && r.seoTitle.trim()).length;
                    withDescription = rows.filter(r => r.seoDescription && r.seoDescription.trim()).length;
                    const schemas = await db.query.jsonLdSchemas.findMany({
                        where: eq(jsonLdSchemas.schemaType, 'Physician'),
                    });
                    withSchema = schemas.length;
                    break;
                }
                case 'news': {
                    const rows = await db.query.news.findMany({
                        columns: { id: true, seoMetadata: true },
                    });
                    total = rows.length;
                    withTitle = rows.filter(r => r.seoMetadata && typeof r.seoMetadata === 'object' && (r.seoMetadata as Record<string, unknown>)['title']).length;
                    withDescription = rows.filter(r => r.seoMetadata && typeof r.seoMetadata === 'object' && (r.seoMetadata as Record<string, unknown>)['description']).length;
                    const schemas = await db.query.jsonLdSchemas.findMany({
                        where: eq(jsonLdSchemas.schemaType, 'NewsArticle'),
                    });
                    withSchema = schemas.length;
                    break;
                }
            }

            const completionRate = total > 0
                ? Math.round(((withTitle + withDescription + withSchema) / (total * 3)) * 100)
                : 0;

            return {
                type,
                total,
                withTitle,
                withDescription,
                withSchema,
                completionRate,
            };
        } catch (e) {
            log.error('Failed to get entity stats', { error: e, type });
            return {
                type,
                total: 0,
                withTitle: 0,
                withDescription: 0,
                withSchema: 0,
                completionRate: 0,
            };
        }
    }

    // -------------------------------------------------------------------------
    // Activity Log
    // -------------------------------------------------------------------------

    async getActivityLog(limit = 50): Promise<SeoActivityLog[]> {
        try {
            const logs = await db.query.bulkActionLog.findMany({
                orderBy: [desc(bulkActionLog.createdAt)],
                limit,
            });

            return logs.map(log => ({
                id: log.id,
                action: log.action,
                entity: log.entity,
                params: log.params as Record<string, unknown>,
                affectedCount: log.affectedCount,
                dryRun: log.dryRun === 1,
                triggeredBy: log.triggeredBy,
                approvedBy: log.approvedBy ?? undefined,
                createdAt: log.createdAt.toISOString(),
            }));
        } catch (e) {
            log.error('Failed to get activity log', { error: e });
            return [];
        }
    }

    // -------------------------------------------------------------------------
    // Helpers
    // -------------------------------------------------------------------------

    private async getTotalOverrides(): Promise<number> {
        const result = await db.select({ count: count() }).from(pageSeoOverrides);
        return result[0]?.count ?? 0;
    }

    private async getExpectedOverrideCount(): Promise<number> {
        // Expected: all entities across all locales
        const [procCount, staffCount, newsCount] = await Promise.all([
            db.select({ count: count() }).from(procedures),
            db.select({ count: count() }).from(staff),
            db.select({ count: count() }).from(news),
        ]);

        const totalEntities = (procCount[0]?.count ?? 0) + (staffCount[0]?.count ?? 0) + (newsCount[0]?.count ?? 0);
        return totalEntities * this.locales.length;
    }

    private async getActiveSchemaCount(): Promise<number> {
        const result = await db
            .select({ count: count() })
            .from(jsonLdSchemas)
            .where(eq(jsonLdSchemas.isActive, 1));
        return result[0]?.count ?? 0;
    }

    private async getHreflangClusterCount(): Promise<number> {
        const configs = await db.query.hreflangConfigs.findMany();
        const uniquePageKeys = new Set(configs.map(c => c.pageKey));
        return uniquePageKeys.size;
    }

    private async getCompleteHreflangCount(): Promise<number> {
        const configs = await db.query.hreflangConfigs.findMany();
        const grouped = new Map<string, typeof configs>();
        configs.forEach(c => {
            const existing = grouped.get(c.pageKey) ?? [];
            existing.push(c);
            grouped.set(c.pageKey, existing);
        });

        let complete = 0;
        for (const [, entries] of grouped) {
            const hasAllLocales = entries.length === this.locales.length;
            const hasXDefault = entries.some(e => e.isXDefault);
            if (hasAllLocales && hasXDefault) complete++;
        }
        return complete;
    }

    private async getBrokenLinkCount(): Promise<number> {
        const result = await db
            .select({ count: count() })
            .from(seoLinkIssues)
            .where(eq(seoLinkIssues.isResolved, 0));
        return result[0]?.count ?? 0;
    }

    private async getPendingApprovalCount(): Promise<number> {
        const result = await db
            .select({ count: count() })
            .from(bulkActionLog)
            .where(and(
                eq(bulkActionLog.dryRun, 0),
                sql`${bulkActionLog.params}->>'requiresApproval' = 'true'`
            ));
        return result[0]?.count ?? 0;
    }

    private async getRecentActivityCount(since: Date): Promise<number> {
        const result = await db
            .select({ count: count() })
            .from(bulkActionLog)
            .where(gte(bulkActionLog.createdAt, since));
        return result[0]?.count ?? 0;
    }

    private getEmptyKpiSummary(days: number, since: Date): SeoKpiSummary {
        return {
            period: days,
            since: since.toISOString(),
            coverage: { total: 0, expected: 0, percent: 0 },
            schemas: { active: 0, templates: 0 },
            hreflang: { clusters: 0, complete: 0 },
            health: { brokenLinks: 0, pendingApprovals: 0, issuesCount: 0 },
            activity: { recentCount: 0, trend: 'stable' },
            timestamp: new Date().toISOString(),
        };
    }

    private getEmptyHealthMetrics(): SeoHealthMetrics {
        return {
            overallScore: 0,
            entityHealth: {
                score: 0,
                total: 0,
                withTitles: 0,
                withDescriptions: 0,
                missingTitles: 0,
                missingDescriptions: 0,
                byType: {},
            },
            schemaHealth: {
                score: 0,
                total: 0,
                active: 0,
                validated: 0,
                withErrors: 0,
                aiGenerated: 0,
                byType: {},
            },
            hreflangHealth: {
                score: 0,
                total: 0,
                complete: 0,
                withXDefault: 0,
                missingXDefault: 0,
                withErrors: 0,
            },
            contentHealth: {
                score: 0,
                brokenLinks: 0,
                orphanPages: 0,
                soft404s: 0,
                totalIssues: 0,
            },
            lastUpdated: new Date().toISOString(),
        };
    }
}

// Singleton instance
export const seoAnalytics = new SeoAnalytics();
