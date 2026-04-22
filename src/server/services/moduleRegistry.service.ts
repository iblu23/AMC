import {
    getAllModules,
    getAccessRowsForRole,
    getAccessRow,
    type AppModuleRow,
    type RoleModuleAccessRow,
} from '@/server/repositories/moduleRegistry.repository';
import {
    ROLES,
    MODULE_ACTIONS,
    hasModuleAccess,
    type ModuleSlug,
    type ModuleAction,
} from '@/server/security/rbac';

// ── Public types ──────────────────────────────────────────────────────────────

export type ModuleWithAccess = AppModuleRow & {
    /** Allowed action strings for the requesting role. ["*"] = all. */
    allowedActions: string[];
};

export type ModuleRegistryForRole = {
    modules: ModuleWithAccess[];
    /** Flat map: moduleSlug → allowedActions (convenience for UI gating). */
    accessMap: Record<string, string[]>;
};

// ── Service ───────────────────────────────────────────────────────────────────

/**
 * Returns the full module registry enriched with role-level access data.
 *
 * Superadmin receives wildcard ["*"] for every module regardless of DB rows.
 * Other roles are driven by the role_module_access table (deny-by-default).
 */
export async function getModuleRegistryForRole(role: string): Promise<ModuleRegistryForRole> {
    const isSuperAdmin = role === ROLES.SUPER_ADMIN;

    const [modules, accessRows] = await Promise.all([
        getAllModules(),
        isSuperAdmin ? Promise.resolve([]) : getAccessRowsForRole(role),
    ]);

    // Build a fast lookup: moduleSlug → allowedActions
    const accessBySlug = new Map<string, string[]>(
        accessRows.map((row: RoleModuleAccessRow) => [row.moduleSlug, row.allowedActions])
    );

    const enriched: ModuleWithAccess[] = modules.map((mod) => ({
        ...mod,
        allowedActions: isSuperAdmin
            ? [MODULE_ACTIONS.WILDCARD]
            : (accessBySlug.get(mod.slug) ?? []),
    }));

    const accessMap: Record<string, string[]> = {};
    for (const mod of enriched) {
        accessMap[mod.slug] = mod.allowedActions;
    }

    return { modules: enriched, accessMap };
}

/**
 * Boolean check for a single (role, moduleSlug, action) combination.
 * Suitable for server-side gating in route handlers and service layer guards.
 */
export async function checkModuleAccess(
    role: string,
    moduleSlug: ModuleSlug | string,
    action: ModuleAction | string = MODULE_ACTIONS.READ
): Promise<boolean> {
    // Superadmin fast-path — no DB query needed.
    if (role === ROLES.SUPER_ADMIN) return true;

    const row = await getAccessRow(role, moduleSlug);
    return hasModuleAccess(role, row?.allowedActions ?? [], action);
}
