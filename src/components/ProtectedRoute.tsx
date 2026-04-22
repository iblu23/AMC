'use client';

import { logger } from '@/lib/client-logger';
import { useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { clearAuthToken } from '@/domains/auth/services/client';
import { useSessionCache } from '@/hooks/useSessionCache';
import { AdminSkeleton } from '@/components/SkeletonLoader';
import { useAdminAccess } from '@/features/auth/components/AdminAccessContext';
import { ROLES } from '@/server/security/rbac';

interface ProtectedRouteProps {
    children: React.ReactNode;
    allowedRoles?: readonly string[];
    requiredPermissions?: readonly string[];
    requireAllPermissions?: boolean;
    redirectTo?: string;
    unauthorizedPath?: string;
}

function resolveLocalePrefix(pathname: string | null): string {
    if (!pathname) return '';

    const segments = pathname.split('/').filter(Boolean);
    if (segments.length === 0) return '';

    return `/${segments[0]}`;
}

function withLocalePrefix(pathname: string | null, targetPath: string): string {
    if (/^\/(pl|en|de)\//.test(targetPath)) {
        return targetPath;
    }

    return `${resolveLocalePrefix(pathname)}${targetPath}`;
}

/**
 * Auth guard for admin routes.
 *
 * Fast path: if the session cache holds a valid auth token from this browser
 * session, children are rendered immediately without waiting for the network.
 * Role and permission checks are enforced against the live user payload from
 * AdminSessionManager / AdminAccessProvider.
 */
export default function ProtectedRoute({
    children,
    allowedRoles = [ROLES.ADMIN, ROLES.SUPER_ADMIN],
    requiredPermissions = [],
    requireAllPermissions = false,
    redirectTo = '/admin/login',
    unauthorizedPath = '/admin/no-access',
}: ProtectedRouteProps) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const {
        data: cachedAuth,
        remove: clearCache,
        isHydrated,
    } = useSessionCache<boolean>('auth:verified');
    const { user, status, hasRole, hasAnyPermission, hasAllPermissions } = useAdminAccess();

    const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(
        // Optimistically trust the cache — null means "undetermined"
        null
    );
    const [isLoading, setIsLoading] = useState(true);
    const hasRedirectedRef = useRef(false);

    const currentPathWithQuery = useMemo(() => {
        const query = searchParams.toString();
        if (!pathname) return '/';
        return query.length > 0 ? `${pathname}?${query}` : pathname;
    }, [pathname, searchParams]);

    const roleAllowed = useMemo(() => {
        if (allowedRoles.length === 0) return true;
        return hasRole(allowedRoles);
    }, [allowedRoles, hasRole]);

    const permissionsAllowed = useMemo(() => {
        if (requiredPermissions.length === 0) return true;
        return requireAllPermissions
            ? hasAllPermissions(requiredPermissions)
            : hasAnyPermission(requiredPermissions);
    }, [hasAllPermissions, hasAnyPermission, requireAllPermissions, requiredPermissions]);

    useEffect(() => {
        if (!isHydrated) return;

        // Fast path: cache hit — show content immediately while the session
        // manager performs background re-validation.
        if (cachedAuth === true) {
            setIsAuthenticated(true);
            setIsLoading(false);
            return;
        }

        if (status === 'authenticated' && user) {
            setIsAuthenticated(true);
            setIsLoading(false);
            return;
        }

        if (status === 'unauthenticated') {
            clearCache();
            setIsAuthenticated(false);
            setIsLoading(false);
            return;
        }

        setIsLoading(true);
    }, [cachedAuth, clearCache, isHydrated, status, user]);

    useEffect(() => {
        if (hasRedirectedRef.current || isLoading) {
            return;
        }

        if (!isAuthenticated || status === 'unauthenticated') {
            clearCache();
            clearAuthToken();
            hasRedirectedRef.current = true;
            const loginPath = withLocalePrefix(pathname, redirectTo);
            const query = new URLSearchParams({ redirectTo: currentPathWithQuery });
            router.replace(`${loginPath}?${query.toString()}`);
            return;
        }

        if (!roleAllowed || !permissionsAllowed) {
            logger.warn('ProtectedRoute blocked navigation', {
                pathname,
                role: user?.role,
                requiredPermissions,
                allowedRoles,
            });
            hasRedirectedRef.current = true;
            router.replace(withLocalePrefix(pathname, unauthorizedPath));
        }
    }, [
        allowedRoles,
        clearCache,
        currentPathWithQuery,
        isAuthenticated,
        isLoading,
        pathname,
        permissionsAllowed,
        redirectTo,
        requiredPermissions,
        roleAllowed,
        router,
        status,
        unauthorizedPath,
        user?.role,
    ]);

    // SSR / pre-hydration: show structured skeleton (not a spinner)
    if (!isHydrated || isLoading) {
        return <AdminSkeleton />;
    }

    if (!isAuthenticated || !roleAllowed || !permissionsAllowed) {
        return null;
    }

    return <>{children}</>;
}
