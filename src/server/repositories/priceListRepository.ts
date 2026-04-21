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
import { procedureCategories, staff } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { log } from '@/lib/logger';
import type { ProcedureCategory } from '@/services/adminApi';
import type { PricingDoctor } from '@/services/api';

/**
 * Fetch all active procedure categories
 * Used for TIER 1: Static Content (force-cache)
 *
 * Query optimization:
 * - Filters: active categories only
 * - Sorting: by display order
 * - Caching: server-side (24h) + ISR (1h)
 */
export async function getProcedureCategoriesFromDb(): Promise<ProcedureCategory[]> {
    try {
        log.debug('Querying active procedure categories from database');

        const categories = await db.query.procedureCategories.findMany({
            where: eq(procedureCategories.isActive, 1),
            orderBy: (categories, { asc }) => [asc(categories.orderIndex)],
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
            count: categories.length,
        });

        return categories.map((category) => ({
            id: category.id,
            name: category.name,
            slug: category.slug,
            description: category.description ?? undefined,
            icon_url: category.iconUrl ?? undefined,
            background_image_url: category.backgroundImageUrl ?? undefined,
            order_index: category.orderIndex,
            is_active: category.isActive === 1,
            created_at: category.createdAt.toISOString(),
            updated_at: category.updatedAt.toISOString(),
        }));
    } catch (error) {
        log.error('Error fetching procedure categories from database', {
            error,
        });
        return [];
    }
}

/**
 * Fetch all pricing doctors with procedure override counts
 * Used for TIER 2a: Semi-Static Content (ISR/revalidate)
 *
 * Query optimization:
 * - Joins: staff → staffProcedures for override counting
 * - Filters: staff with active status and procedure count > 0
 * - Sorting: by name
 * - Caching: server-side (1h) + ISR (30min)
 */
export async function getPricingDoctorsFromDb(): Promise<PricingDoctor[]> {
    try {
        log.debug('Querying pricing doctors with procedure overrides');

        // Get doctors with staff procedure counts
        const doctors = await db.query.staff.findMany({
            where: and(eq(staff.isActive, 1), eq(staff.isDoctor, 1)),
            with: {
                staffProcedures: true,
            },
            orderBy: (staff, { asc }) => [asc(staff.name)],
            columns: {
                id: true,
                name: true,
                title: true,
                specialization: true,
                imageUrl: true,
            },
        });

        // Transform to match PricingDoctor interface
        const pricingDoctors: PricingDoctor[] = doctors.map((doctor) => ({
            id: doctor.id,
            name: doctor.name,
            title: doctor.title ?? undefined,
            specialization: doctor.specialization ?? undefined,
            image_url: doctor.imageUrl ?? undefined,
            override_count: doctor.staffProcedures?.length ?? 0,
            procedure_count: doctor.staffProcedures?.length ?? 0,
        }));

        log.debug('Successfully fetched pricing doctors', {
            count: pricingDoctors.length,
            doctorsWithOverrides: pricingDoctors.filter((d) => (d.override_count ?? 0) > 0).length,
        });

        return pricingDoctors;
    } catch (error) {
        log.error('Error fetching pricing doctors from database', {
            error,
        });
        return [];
    }
}

/**
 * Fetch section background URL by page key
 * Used for TIER 2b: Semi-Static Content (ISR/revalidate)
 *
 * Query optimization:
 * - Direct lookup by page key
 * - Returns single URL or null
 * - Caching: server-side (1h) + ISR (30min)
 *
 * TODO: Implement this query when sectionBackgrounds table is available
 */
export async function getSectionBackgroundFromDb(pageKey: string): Promise<string | null> {
    try {
        log.debug('Querying section background for page', { pageKey });

        // Placeholder: In production, query sectionBackgrounds table
        // const background = await db.query.sectionBackgrounds.findFirst({
        //     where: eq(sectionBackgrounds.pageKey, pageKey),
        //     columns: {
        //         backgroundUrl: true,
        //     },
        // });
        //
        // return background?.backgroundUrl ?? null;

        return null;
    } catch (error) {
        log.error('Error fetching section background from database', {
            error,
            pageKey,
        });
        return null;
    }
}

/**
 * Concrete repository implementation
 * Provides IPriceListRepository interface for the Orchestrator Service
 */
export class PriceListRepositoryImpl {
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
