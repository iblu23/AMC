/**
 * rbac.ts — Core Role-Based Access Control Engine
 *
 * Architecture: Deny-by-Default
 * ─────────────────────────────
 * Every access check begins with DENY. A request is only ALLOWED when the
 * caller's role (or an explicit DB-granted permission) explicitly covers the
 * requested permission. Unknown roles always deny.
 *
 * Role Hierarchy (ascending authority):
 *   user (0) < admin (1) < superadmin (2)
 *
 * Superadmin-exclusive permissions are hard-coded as a deny-set for all
 * other roles; no DB permission grant can override them.
 *
 * Usage:
 *   import { assertSuperAdmin, assertPermission, PERMISSIONS } from '@/server/security/rbac';
 *   assertSuperAdmin(decoded.role);                          // throws RbacError if not superadmin
 *   assertPermission(user.role, user.permissions, 'users:delete');
 *   hasPermission('admin', [], PERMISSIONS.PRICING_WRITE);  // boolean
 */

// ── Role constants ────────────────────────────────────────────────────────────

export const ROLES = {
    SUPER_ADMIN: 'superadmin',
    ADMIN: 'admin',
    USER: 'user',
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

/** Ordered rank — higher number = more authority. */
const ROLE_RANK: Record<Role, number> = {
    user: 0,
    admin: 1,
    superadmin: 2,
};

// ── Permission constants (resource:action, deny-by-default) ──────────────────

export const PERMISSIONS = {
    // ── User management ──────────────────────────────────────────────────────
    /** List / view admin users. */
    USERS_READ: 'users:read',
    /** Create / update admin user records. */
    USERS_WRITE: 'users:write',
    /** Delete an admin user. Superadmin-only. */
    USERS_DELETE: 'users:delete',
    /** Assign or change a user's role. Superadmin-only. */
    USERS_ROLE_ASSIGN: 'users:role_assign',
    /** Terminate another user's active sessions. */
    USERS_SESSIONS_MANAGE: 'users:sessions_manage',

    // ── Security & audit ─────────────────────────────────────────────────────
    /** Read security events / intrusion-detection stream. */
    SECURITY_EVENTS_READ: 'security:events_read',
    /** Read full audit log records. */
    AUDIT_LOGS_READ: 'security:audit_logs_read',
    /** Disable / reset 2FA for another user. Superadmin-only. */
    TWO_FA_MANAGE: 'security:2fa_manage',

    // ── Procedures / content ─────────────────────────────────────────────────
    PROCEDURES_READ: 'procedures:read',
    PROCEDURES_WRITE: 'procedures:write',
    PROCEDURES_DELETE: 'procedures:delete',
    PROCEDURES_PUBLISH: 'procedures:publish',

    // ── Pricing ──────────────────────────────────────────────────────────────
    PRICING_READ: 'pricing:read',
    PRICING_WRITE: 'pricing:write',
    PRICING_DELETE: 'pricing:delete',

    // ── Staff ─────────────────────────────────────────────────────────────────
    STAFF_READ: 'staff:read',
    STAFF_WRITE: 'staff:write',
    STAFF_DELETE: 'staff:delete',

    // ── Bookings ──────────────────────────────────────────────────────────────
    BOOKINGS_READ: 'bookings:read',
    BOOKINGS_WRITE: 'bookings:write',
    BOOKINGS_DELETE: 'bookings:delete',

    // ── News ──────────────────────────────────────────────────────────────────
    NEWS_READ: 'news:read',
    NEWS_WRITE: 'news:write',
    NEWS_DELETE: 'news:delete',
    NEWS_PUBLISH: 'news:publish',

    // ── Testimonials ──────────────────────────────────────────────────────────
    TESTIMONIALS_READ: 'testimonials:read',
    TESTIMONIALS_WRITE: 'testimonials:write',
    TESTIMONIALS_DELETE: 'testimonials:delete',

    // ── Media ─────────────────────────────────────────────────────────────────
    MEDIA_READ: 'media:read',
    MEDIA_UPLOAD: 'media:upload',
    MEDIA_DELETE: 'media:delete',

    // ── Translations ──────────────────────────────────────────────────────────
    TRANSLATIONS_READ: 'translations:read',
    TRANSLATIONS_WRITE: 'translations:write',

    // ── SEO ───────────────────────────────────────────────────────────────────
    SEO_READ: 'seo:read',
    SEO_WRITE: 'seo:write',

    // ── AI features ───────────────────────────────────────────────────────────
    AI_USE: 'ai:use',

    // ── System configuration ──────────────────────────────────────────────────
    SYSTEM_CONFIG_READ: 'system:config_read',
    /** Write system-level settings. Superadmin-only. */
    SYSTEM_CONFIG_WRITE: 'system:config_write',
    /** Manually trigger exchange-rate refresh. Superadmin-only. */
    SYSTEM_EXCHANGE_RATES: 'system:exchange_rates_manage',

    // ── GDPR / data privacy ───────────────────────────────────────────────────
    GDPR_REQUESTS_READ: 'gdpr:requests_read',
    /** Process / resolve GDPR data requests. Superadmin-only. */
    GDPR_REQUESTS_MANAGE: 'gdpr:requests_manage',

    // ── Observability / telemetry ─────────────────────────────────────────────
    OBSERVABILITY_READ: 'observability:read',
    /** Write observability config / drain events. Superadmin-only. */
    OBSERVABILITY_WRITE: 'observability:write',
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

// ── Superadmin-exclusive permissions ─────────────────────────────────────────
//
// These are HARD-DENIED for every role below superadmin.
// A DB-level permissions grant CANNOT override this set.
//

export const SUPERADMIN_ONLY_PERMISSIONS: ReadonlySet<Permission> = new Set<Permission>([
    PERMISSIONS.USERS_DELETE,
    PERMISSIONS.USERS_ROLE_ASSIGN,
    PERMISSIONS.TWO_FA_MANAGE,
    PERMISSIONS.SYSTEM_CONFIG_WRITE,
    PERMISSIONS.SYSTEM_EXCHANGE_RATES,
    PERMISSIONS.GDPR_REQUESTS_MANAGE,
    PERMISSIONS.OBSERVABILITY_WRITE,
]);

// ── Admin permission set (deny-by-default allowlist) ────────────────────────

const ADMIN_PERMISSION_SET: ReadonlySet<Permission> = new Set<Permission>([
    PERMISSIONS.USERS_READ,
    PERMISSIONS.USERS_WRITE,
    PERMISSIONS.USERS_SESSIONS_MANAGE,
    PERMISSIONS.SECURITY_EVENTS_READ,
    PERMISSIONS.AUDIT_LOGS_READ,
    PERMISSIONS.PROCEDURES_READ,
    PERMISSIONS.PROCEDURES_WRITE,
    PERMISSIONS.PROCEDURES_DELETE,
    PERMISSIONS.PROCEDURES_PUBLISH,
    PERMISSIONS.PRICING_READ,
    PERMISSIONS.PRICING_WRITE,
    PERMISSIONS.PRICING_DELETE,
    PERMISSIONS.STAFF_READ,
    PERMISSIONS.STAFF_WRITE,
    PERMISSIONS.STAFF_DELETE,
    PERMISSIONS.BOOKINGS_READ,
    PERMISSIONS.BOOKINGS_WRITE,
    PERMISSIONS.BOOKINGS_DELETE,
    PERMISSIONS.NEWS_READ,
    PERMISSIONS.NEWS_WRITE,
    PERMISSIONS.NEWS_DELETE,
    PERMISSIONS.NEWS_PUBLISH,
    PERMISSIONS.TESTIMONIALS_READ,
    PERMISSIONS.TESTIMONIALS_WRITE,
    PERMISSIONS.TESTIMONIALS_DELETE,
    PERMISSIONS.MEDIA_READ,
    PERMISSIONS.MEDIA_UPLOAD,
    PERMISSIONS.MEDIA_DELETE,
    PERMISSIONS.TRANSLATIONS_READ,
    PERMISSIONS.TRANSLATIONS_WRITE,
    PERMISSIONS.SEO_READ,
    PERMISSIONS.SEO_WRITE,
    PERMISSIONS.AI_USE,
    PERMISSIONS.SYSTEM_CONFIG_READ,
    PERMISSIONS.GDPR_REQUESTS_READ,
    PERMISSIONS.OBSERVABILITY_READ,
]);

// ── User permission set (limited to public-facing + own account) ─────────────

const USER_PERMISSION_SET: ReadonlySet<Permission> = new Set<Permission>([
    PERMISSIONS.BOOKINGS_READ,
]);

// ── Role → Permission lookup table ────────────────────────────────────────────

const ALL_PERMISSIONS = new Set<Permission>(Object.values(PERMISSIONS) as Permission[]);

const ROLE_PERMISSIONS: Record<Role, ReadonlySet<Permission>> = {
    superadmin: ALL_PERMISSIONS,
    admin: ADMIN_PERMISSION_SET,
    user: USER_PERMISSION_SET,
};

// ── Boolean helpers ───────────────────────────────────────────────────────────

/** Returns true only if role === 'superadmin'. */
export function isSuperAdmin(role: string | undefined | null): boolean {
    return role === ROLES.SUPER_ADMIN;
}

/** Returns true if role is 'admin' OR 'superadmin'. */
export function isAdmin(role: string | undefined | null): boolean {
    return role === ROLES.ADMIN || role === ROLES.SUPER_ADMIN;
}

/**
 * Returns true if `role` is at least as privileged as `minimum`.
 * Unknown role strings always return false (deny-by-default).
 */
export function isAtLeast(role: string | undefined | null, minimum: Role): boolean {
    if (!role || !(role in ROLE_RANK)) return false;
    return ROLE_RANK[role as Role] >= ROLE_RANK[minimum];
}

/**
 * Deny-by-default role-level check.
 * Returns true ONLY if the caller's base role explicitly covers `permission`.
 * Does NOT consider DB-granted permissions — use `hasPermission()` for that.
 */
export function roleHasPermission(
    role: string | undefined | null,
    permission: Permission
): boolean {
    if (!role) return false;
    if (role === ROLES.SUPER_ADMIN) return true;
    const set = ROLE_PERMISSIONS[role as Role];
    if (!set) return false; // unknown role → deny
    return set.has(permission);
}

/**
 * Full permission check combining role-level and DB-granted permissions.
 *
 * Rules (evaluated in order):
 *  1. No role → DENY.
 *  2. Superadmin → ALLOW unconditionally.
 *  3. Permission is in SUPERADMIN_ONLY_PERMISSIONS → DENY for any non-superadmin.
 *  4. Role-level set covers permission → ALLOW.
 *  5. DB-granted permissions include the permission → ALLOW.
 *  6. Otherwise → DENY.
 *
 * DB grants are additive overlays for scoped roles. They cannot circumvent
 * SUPERADMIN_ONLY_PERMISSIONS — the hard-deny in rule 3 is evaluated first.
 */
export function hasPermission(
    role: string | null | undefined,
    dbPermissions: string[],
    permission: Permission
): boolean {
    if (!role) return false;
    if (role === ROLES.SUPER_ADMIN) return true;

    // Hard-deny superadmin-only permissions for every other role
    if (SUPERADMIN_ONLY_PERMISSIONS.has(permission)) return false;

    if (roleHasPermission(role, permission)) return true;

    return Array.isArray(dbPermissions) && dbPermissions.includes(permission);
}

// ── Assertion helpers (throw on deny) ────────────────────────────────────────

/**
 * Asserts the caller is a Superadmin.
 * @throws {RbacError} 403 SUPERADMIN_REQUIRED if the role is anything else.
 */
export function assertSuperAdmin(role: string | undefined | null): void {
    if (!isSuperAdmin(role)) {
        throw new RbacError('Superadmin access required', 403, 'SUPERADMIN_REQUIRED');
    }
}

/**
 * Asserts the caller's role/permissions cover `permission`.
 * @throws {RbacError} 403 PERMISSION_DENIED if the check fails.
 */
export function assertPermission(
    role: string | undefined | null,
    dbPermissions: string[],
    permission: Permission
): void {
    if (!hasPermission(role, dbPermissions, permission)) {
        throw new RbacError(`Permission required: ${permission}`, 403, 'PERMISSION_DENIED');
    }
}

/**
 * Asserts the caller holds at minimum the given role level.
 * @throws {RbacError} 403 INSUFFICIENT_ROLE if the rank is too low.
 */
export function assertAtLeast(role: string | undefined | null, minimum: Role): void {
    if (!isAtLeast(role, minimum)) {
        throw new RbacError(`Minimum role required: ${minimum}`, 403, 'INSUFFICIENT_ROLE');
    }
}

// ── Error class ───────────────────────────────────────────────────────────────

export class RbacError extends Error {
    readonly statusCode: number;
    readonly code: string;

    constructor(message: string, statusCode: number, code: string) {
        super(message);
        this.name = 'RbacError';
        this.statusCode = statusCode;
        this.code = code;
    }
}

// ── Utility: list all permissions granted to a role ───────────────────────────

/** Returns the sorted list of permissions granted to `role` at the role level. */
export function getPermissionsForRole(role: string): Permission[] {
    const set = ROLE_PERMISSIONS[role as Role] ?? new Set<Permission>();
    return [...set].sort();
}

/** Returns true if `permission` is reserved exclusively for superadmin. */
export function isSuperAdminOnlyPermission(permission: string): boolean {
    return SUPERADMIN_ONLY_PERMISSIONS.has(permission as Permission);
}

// ── Module Registry constants ─────────────────────────────────────────────────
//
// Canonical slug identifiers for every module in the app_modules table.
// These are the keys used in role_module_access.module_slug.
//

export const MODULE_SLUGS = {
    DASHBOARD: 'dashboard',
    ANALYTICS: 'analytics',
    MESSAGES: 'messages',
    TEAM: 'team',
    PROCEDURES: 'procedures',
    PRICE_LIST: 'price-list',
    NEWS: 'news',
    GALLERY: 'gallery',
    GALLERY_SECTIONS: 'gallery-sections',
    ADMIN_USERS: 'admin-users',
    AI_CHATBOT: 'ai-chatbot',
    AGENT_PLATFORM: 'agent-platform',
    TESTIMONIALS: 'testimonials',
    PATIENT_CONTENT: 'patient-content',
    LOCAL_SEO: 'local-seo',
    ACCOUNT: 'account',
} as const;

export type ModuleSlug = (typeof MODULE_SLUGS)[keyof typeof MODULE_SLUGS];

/**
 * Module-level action strings stored in role_module_access.allowed_actions.
 *
 * '*' is the superadmin wildcard — no additional actions need to be checked.
 * Granular strings apply to scoped (admin / user) role rows.
 */
export const MODULE_ACTIONS = {
    /** Full access — resolve true for any action check. */
    WILDCARD: '*',
    READ: 'read',
    WRITE: 'write',
    DELETE: 'delete',
    PUBLISH: 'publish',
    EXPORT: 'export',
    IMPORT: 'import',
} as const;

export type ModuleAction = (typeof MODULE_ACTIONS)[keyof typeof MODULE_ACTIONS];

// ── Module-level access helpers ───────────────────────────────────────────────

/**
 * Returns true if `allowedActions` covers `action`.
 *
 * A wildcard entry ("*") grants all actions unconditionally.
 * An empty array means the module is explicitly denied.
 */
export function isModuleActionAllowed(
    allowedActions: string[],
    action: ModuleAction | string
): boolean {
    if (!Array.isArray(allowedActions) || allowedActions.length === 0) return false;
    return allowedActions.includes(MODULE_ACTIONS.WILDCARD) || allowedActions.includes(action);
}

/**
 * Convenience check — combines the superadmin fast-path with an actions check.
 *
 * @param role           The caller's role string.
 * @param allowedActions The allowedActions array from the role_module_access row for this module.
 *                       Pass an empty array when the row is absent (deny-by-default).
 * @param action         The action being requested (default: 'read').
 */
export function hasModuleAccess(
    role: string | null | undefined,
    allowedActions: string[],
    action: ModuleAction | string = MODULE_ACTIONS.READ
): boolean {
    if (!role) return false;
    // Superadmin always passes — no DB row required.
    if (role === ROLES.SUPER_ADMIN) return true;
    return isModuleActionAllowed(allowedActions, action);
}
