import { ROLES } from '@/server/security/rbac';

export type AdminNavRole = string | null | undefined;

export const ADMIN_NAV_SECTION_IDS = {
    ADMIN_CORE: 'admin-core',
    CONTENT_MANAGEMENT: 'content-management',
    BUSINESS_OPERATIONS: 'business-operations',
    COMMUNICATION: 'communication',
    ADVANCED_TOOLS: 'advanced-tools',
    USER_MANAGEMENT: 'user-management',
} as const;

export type AdminNavSectionId = (typeof ADMIN_NAV_SECTION_IDS)[keyof typeof ADMIN_NAV_SECTION_IDS];

export type AdminNavItemConfig<TId extends string = string> = {
    id: TId;
    section: AdminNavSectionId;
    allowedRoles?: readonly string[];
};

export type AdminNavSection<TItem extends AdminNavItemConfig = AdminNavItemConfig> = {
    id: AdminNavSectionId;
    items: TItem[];
};

export const DEFAULT_ADMIN_NAV_ROLES = [ROLES.ADMIN, ROLES.SUPER_ADMIN] as const;

export const ADMIN_NAV_SECTION_ORDER: readonly AdminNavSectionId[] = [
    ADMIN_NAV_SECTION_IDS.ADMIN_CORE,
    ADMIN_NAV_SECTION_IDS.CONTENT_MANAGEMENT,
    ADMIN_NAV_SECTION_IDS.BUSINESS_OPERATIONS,
    ADMIN_NAV_SECTION_IDS.COMMUNICATION,
    ADMIN_NAV_SECTION_IDS.ADVANCED_TOOLS,
    ADMIN_NAV_SECTION_IDS.USER_MANAGEMENT,
];

export const SUPERADMIN_ONLY_NAV_IDS = new Set([
    'admin-users',
    'chatbot',
    'agent-platform',
    'seo-command-center',
] as const);

export function getAllowedRolesForNavItem(item: AdminNavItemConfig): readonly string[] {
    if (item.allowedRoles && item.allowedRoles.length > 0) {
        return item.allowedRoles;
    }

    if (
        SUPERADMIN_ONLY_NAV_IDS.has(
            item.id as typeof SUPERADMIN_ONLY_NAV_IDS extends Set<infer T> ? T : never
        )
    ) {
        return [ROLES.SUPER_ADMIN];
    }

    return DEFAULT_ADMIN_NAV_ROLES;
}

export function canViewAdminNavItem(role: AdminNavRole, item: AdminNavItemConfig): boolean {
    if (!role) {
        return false;
    }

    return getAllowedRolesForNavItem(item).includes(role);
}

export function filterAdminNavItems<TItem extends AdminNavItemConfig>(
    role: AdminNavRole,
    allItems: readonly TItem[]
): TItem[] {
    return allItems.filter((item) => canViewAdminNavItem(role, item));
}

export function groupAdminNavItems<TItem extends AdminNavItemConfig>(
    role: AdminNavRole,
    allItems: readonly TItem[]
): AdminNavSection<TItem>[] {
    const visibleItems = filterAdminNavItems(role, allItems);

    return ADMIN_NAV_SECTION_ORDER.map((sectionId) => ({
        id: sectionId,
        items: visibleItems.filter((item) => item.section === sectionId),
    })).filter((section) => section.items.length > 0);
}
