'use client';

import { createContext, useContext, type PropsWithChildren } from 'react';
import type { AuthStatus, AuthUser } from '@/features/auth/types';

export type AdminAccessUser = AuthUser;

export type AdminAccessContextValue = {
    user: AdminAccessUser | null;
    status: AuthStatus;
    refreshSession: () => Promise<boolean>;
    silentRenew: () => Promise<boolean>;
    hasRole: (roles: readonly string[]) => boolean;
    hasPermission: (permission: string) => boolean;
    hasAnyPermission: (permissions: readonly string[]) => boolean;
    hasAllPermissions: (permissions: readonly string[]) => boolean;
};

const AdminAccessContext = createContext<AdminAccessContextValue | null>(null);

export function hasRoleAccess(
    role: string | null | undefined,
    allowedRoles: readonly string[]
): boolean {
    if (!role) return false;
    return allowedRoles.includes(role);
}

export function hasPermissionAccess(
    userPermissions: readonly string[] | null | undefined,
    permission: string
): boolean {
    if (!Array.isArray(userPermissions) || userPermissions.length === 0) return false;
    return userPermissions.includes(permission);
}

export function hasAnyPermissionAccess(
    userPermissions: readonly string[] | null | undefined,
    requiredPermissions: readonly string[]
): boolean {
    if (requiredPermissions.length === 0) return true;
    return requiredPermissions.some((permission) =>
        hasPermissionAccess(userPermissions, permission)
    );
}

export function hasAllPermissionsAccess(
    userPermissions: readonly string[] | null | undefined,
    requiredPermissions: readonly string[]
): boolean {
    if (requiredPermissions.length === 0) return true;
    return requiredPermissions.every((permission) =>
        hasPermissionAccess(userPermissions, permission)
    );
}

export function AdminAccessProvider({
    value,
    children,
}: PropsWithChildren<{ value: AdminAccessContextValue }>) {
    return <AdminAccessContext.Provider value={value}>{children}</AdminAccessContext.Provider>;
}

export function useAdminAccess(): AdminAccessContextValue {
    const context = useContext(AdminAccessContext);

    if (!context) {
        throw new Error('useAdminAccess must be used within <AdminAccessProvider>');
    }

    return context;
}
