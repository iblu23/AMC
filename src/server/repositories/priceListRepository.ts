/**
 * Price List Repository
 *
 * Implements database queries for all price-list-related data.
 * Provides a clean abstraction for data access, enabling:
 * - Easy testing via mocks
 * - Consistent error handling
 * - Centralized query optimization
 * - Type-safe database interactions via Drizzle ORM
 */

import { db } from '@/db/drizzle';
import { procedureCategories, sectionBackgrounds } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { log } from '@/lib/logger';
import { listPricingDoctors } from '@/server/repositories/procedureDoctorPrices.repository';
import type { ProcedureCategory } from '@/services/adminApi';
import type { PricingDoctor } from '@/services/api';

/**
 * Fetch all active procedure categories
 * Used for TIER 1: Static Content (force-cache)
 *
 * Query optimization:
 * - Filters: active categories only (is_active = 1)
 * - Sorting: by order_index ASC (display order)
 * - Covering columns only (no JOINs; small table)
 * - Caching: server-side (24h) + ISR (1h)
 *
 * Failure mode:
 * - Returns [] on query failure so the orchestrator can render
 *   the page with degraded categories rather than crashing.
 */
export async function getProcedureCategoriesFromDb(): Promise<ProcedureCategory[]> {
    const startedAt = Date.now();

    try {
        log.debug('Querying active procedure categories from database');

        const rows = await db.query.procedureCategories.findMany({
            where: eq(procedureCategories.isActive, 1),
            orderBy: (category, { asc }) => [asc(category.orderIndex), asc(category.id)],
            columns: {
                id: true,
                name: true,
                slug: true,
                description: true,
                backgroundImageUrl: true,
                iconUrl: true,
                orderIndex: true,
                isActive: true,
                createdAt: true,
                updatedAt: true,
            },
        });

        log.debug('Successfully fetched procedure categories', {
            count: rows.length,
            durationMs: Date.now() - startedAt,
        });

        return rows.map((category) => ({
            id: category.id,
            name: category.name,
            slug: category.slug,
            description: category.description ?? undefined,
            icon_url: category.iconUrl ?? undefined,
            background_image_url: category.backgroundImageUrl ?? undefined,
            order_index: category.orderIndex,
            is_active: category.isActive === 1,
            created_at: toIsoString(category.createdAt),
            updated_at: toIsoString(category.updatedAt),
        }));
    } catch (error) {
        log.error('Error fetching procedure categories from database', {
            error,
            durationMs: Date.now() - startedAt,
        });
        return [];
    }
}

/**
 * Fetch all pricing doctors with procedure override counts
 * Used for TIER 2a: Semi-Static Content (ISR/revalidate)
 *
 * Delegates to listPricingDoctors() which performs:
 * - Joins: staff ↔ priceCatalogDoctorOverrides (+ optional staffProcedures / priceCatalogEntryStaff)
 * - Filters: active doctors (is_active = 1, is_doctor = 1); non-archived entries
 * - Sorting: founder-first, then order_index, then name
 * - Caching: server-side (1h) + ISR (30min) applied by the orchestrator
 *
 * Failure mode:
 * - Returns [] on query failure so partial `/cennik` render is possible.
 * - Maps each row through the `PricingDoctor` contract so the UI never sees
 *   unnormalized database-shaped objects.
 */
export async function getPricingDoctorsFromDb(): Promise<PricingDoctor[]> {
    const startedAt = Date.now();

    try {
        log.debug('Querying pricing doctors with procedure overrides');

        const rows = await listPricingDoctors();

        const pricingDoctors: PricingDoctor[] = rows.map((row) => ({
            id: row.id,
            name: row.name,
            title: row.title ?? null,
            specialization: row.specialization ?? null,
            image_url: row.image_url ?? null,
            override_count: row.override_count ?? 0,
            procedure_count: row.procedure_count ?? 0,
        }));

        log.debug('Successfully fetched pricing doctors', {
            count: pricingDoctors.length,
            doctorsWithOverrides: pricingDoctors.filter((d) => (d.override_count ?? 0) > 0).length,
            durationMs: Date.now() - startedAt,
        });

        return pricingDoctors;
    } catch (error) {
        log.error('Error fetching pricing doctors from database', {
            error,
            durationMs: Date.now() - startedAt,
        });
        return [];
    }
}

/**
 * Fetch section background URL by page key
 * Used for TIER 2b: Semi-Static Content (ISR/revalidate)
 *
 * Query optimization:
 * - Direct unique lookup by `page_key` (covered by uniqueIndex)
 * - Returns the stored URL or null when no row exists
 * - Caching: server-side (1h) + ISR (30min)
 *
 * Failure mode:
 * - Returns null on query failure so the orchestrator can render the page
 *   with a default background rather than crashing.
 */
export async function getSectionBackgroundFromDb(pageKey: string): Promise<string | null> {
    if (!pageKey || typeof pageKey !== 'string') {
        log.warn('Section background lookup skipped: invalid pageKey', {
            pageKey: String(pageKey),
        });
        return null;
    }

    const startedAt = Date.now();

    try {
        log.debug('Querying section background for page', { pageKey });

        const background = await db.query.sectionBackgrounds.findFirst({
            where: eq(sectionBackgrounds.pageKey, pageKey),
            columns: {
                url: true,
            },
        });

        const url = background?.url ?? null;

        log.debug('Section background lookup complete', {
            pageKey,
            hasUrl: url !== null,
            durationMs: Date.now() - startedAt,
        });

        return url;
    } catch (error) {
        log.error('Error fetching section background from database', {
            error,
            pageKey,
            durationMs: Date.now() - startedAt,
        });
        return null;
    }
}

/**
 * Normalize Drizzle timestamp outputs to ISO strings.
 * Drizzle usually returns `Date` for `timestamp` columns, but some
 * adapters/compat layers may surface strings or numeric epochs.
 */
function toIsoString(value: Date | string | number | null | undefined): string {
    if (value instanceof Date) {
        return value.toISOString();
    }

    if (typeof value === 'string') {
        const parsed = new Date(value);
        return Number.isNaN(parsed.getTime()) ? new Date(0).toISOString() : parsed.toISOString();
    }

    if (typeof value === 'number' && Number.isFinite(value)) {
        return new Date(value).toISOString();
    }

    return new Date(0).toISOString();
}

/**
 * Repository contract consumed by the Performance Orchestrator.
 *
 * Kept local to the repository module so the orchestrator service can
 * depend on a narrow port without importing its concrete implementation.
 */
export interface IPriceListRepository {
    getProcedureCategories(): Promise<ProcedureCategory[]>;
    getPricingDoctors(): Promise<PricingDoctor[]>;
    getSectionBackground(pageKey: string): Promise<string | null>;
}

/**
 * Concrete repository implementation
 * Provides IPriceListRepository interface for the Orchestrator Service
 */
export class PriceListRepositoryImpl implements IPriceListRepository {
    async getProcedureCategories(): Promise<ProcedureCategory[]> {
        return getProcedureCategoriesFromDb();
    }

    async getPricingDoctors(): Promise<PricingDoctor[]> {
        return getPricingDoctorsFromDb();
    }

    async getSectionBackground(pageKey: string): Promise<string | null> {
        return getSectionBackgroundFromDb(pageKey);
    }
}
