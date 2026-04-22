import { db } from '@/db/drizzle';
import { appModules, roleModuleAccess } from '@/db/schema';
import { and, asc, eq } from 'drizzle-orm';
import { log } from '@/lib/logger';

// ── Types ────────────────────────────────────────────────────────────────────

export type AppModuleRow = {
    id: number;
    slug: string;
    label: string;
    description: string | null;
    icon: string | null;
    route: string | null;
    sortOrder: number;
    isActive: number;
};

export type RoleModuleAccessRow = {
    id: number;
    role: string;
    moduleSlug: string;
    allowedActions: string[];
};

// ── Module queries ────────────────────────────────────────────────────────────

/** Returns all active modules ordered by sort_order. */
export async function getAllModules(): Promise<AppModuleRow[]> {
    try {
        return await db
            .select({
                id: appModules.id,
                slug: appModules.slug,
                label: appModules.label,
                description: appModules.description,
                icon: appModules.icon,
                route: appModules.route,
                sortOrder: appModules.sortOrder,
                isActive: appModules.isActive,
            })
            .from(appModules)
            .where(eq(appModules.isActive, 1))
            .orderBy(asc(appModules.sortOrder));
    } catch (err) {
        log.error('moduleRegistry.getAllModules failed', { error: err });
        throw err;
    }
}

/** Returns a single module by its slug, or null if not found. */
export async function getModuleBySlug(slug: string): Promise<AppModuleRow | null> {
    try {
        const rows = await db
            .select({
                id: appModules.id,
                slug: appModules.slug,
                label: appModules.label,
                description: appModules.description,
                icon: appModules.icon,
                route: appModules.route,
                sortOrder: appModules.sortOrder,
                isActive: appModules.isActive,
            })
            .from(appModules)
            .where(and(eq(appModules.slug, slug), eq(appModules.isActive, 1)))
            .limit(1);
        return rows[0] ?? null;
    } catch (err) {
        log.error('moduleRegistry.getModuleBySlug failed', { slug, error: err });
        throw err;
    }
}

// ── Role-access queries ───────────────────────────────────────────────────────

/** Returns all role_module_access rows for a given role. */
export async function getAccessRowsForRole(role: string): Promise<RoleModuleAccessRow[]> {
    try {
        const rows = await db
            .select({
                id: roleModuleAccess.id,
                role: roleModuleAccess.role,
                moduleSlug: roleModuleAccess.moduleSlug,
                allowedActions: roleModuleAccess.allowedActions,
            })
            .from(roleModuleAccess)
            .where(eq(roleModuleAccess.role, role));
        return rows as RoleModuleAccessRow[];
    } catch (err) {
        log.error('moduleRegistry.getAccessRowsForRole failed', { role, error: err });
        throw err;
    }
}

/** Returns the access row for a specific (role, moduleSlug) pair, or null. */
export async function getAccessRow(
    role: string,
    moduleSlug: string
): Promise<RoleModuleAccessRow | null> {
    try {
        const rows = await db
            .select({
                id: roleModuleAccess.id,
                role: roleModuleAccess.role,
                moduleSlug: roleModuleAccess.moduleSlug,
                allowedActions: roleModuleAccess.allowedActions,
            })
            .from(roleModuleAccess)
            .where(
                and(eq(roleModuleAccess.role, role), eq(roleModuleAccess.moduleSlug, moduleSlug))
            )
            .limit(1);
        return rows.length > 0 ? (rows[0] as RoleModuleAccessRow) : null;
    } catch (err) {
        log.error('moduleRegistry.getAccessRow failed', { role, moduleSlug, error: err });
        throw err;
    }
}

/**
 * Upserts the allowed actions for a (role, moduleSlug) pair.
 * Creates the row if absent, updates allowedActions if it already exists.
 */
export async function upsertRoleModuleAccess(
    role: string,
    moduleSlug: string,
    allowedActions: string[]
): Promise<void> {
    try {
        await db
            .insert(roleModuleAccess)
            .values({ role, moduleSlug, allowedActions })
            .onConflictDoUpdate({
                target: [roleModuleAccess.role, roleModuleAccess.moduleSlug],
                set: { allowedActions },
            });
    } catch (err) {
        log.error('moduleRegistry.upsertRoleModuleAccess failed', { role, moduleSlug, error: err });
        throw err;
    }
}
