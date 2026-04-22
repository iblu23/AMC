'use client';

import type { ReactNode } from 'react';
import { useAdminAccess } from '@/features/auth/components/AdminAccessContext';

type PermissionGateProps = {
    children: ReactNode;
    permissions: readonly string[];
    fallback?: ReactNode;
    requireAll?: boolean;
};

export function PermissionGate({
    children,
    permissions,
    fallback = null,
    requireAll = false,
}: PermissionGateProps) {
    const { status, hasAnyPermission, hasAllPermissions } = useAdminAccess();

    if (status === 'loading') {
        return <>{fallback}</>;
    }

    const allowed = requireAll ? hasAllPermissions(permissions) : hasAnyPermission(permissions);
    if (!allowed) {
        return <>{fallback}</>;
    }

    return <>{children}</>;
}
