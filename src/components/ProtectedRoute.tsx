import { logger } from '@/lib/client-logger';
import { useState, useEffect } from 'react';
import { clearAuthToken, getCurrentUser } from '@/domains/auth/services/client';
import { useSessionCache } from '@/hooks/useSessionCache';
import { AdminSkeleton } from '@/components/SkeletonLoader';

interface ProtectedRouteProps {
    children: React.ReactNode;
}

/**
 * Auth guard for admin routes.
 *
 * Fast path: if the session cache holds a valid auth token from this browser
 * session, children are rendered immediately without waiting for the network.
 * A background re-validation still runs to catch revoked sessions.
 */
export default function ProtectedRoute({ children }: ProtectedRouteProps) {
    const {
        data: cachedAuth,
        set: cacheAuth,
        remove: clearCache,
        isHydrated,
    } = useSessionCache<boolean>('auth:verified');

    const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(
        // Optimistically trust the cache — null means "undetermined"
        null
    );
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        if (!isHydrated) return;

        // Fast path: cache hit — show content immediately, validate in background
        if (cachedAuth === true) {
            setIsAuthenticated(true);
            setIsLoading(false);
            // Background re-validate (catches revoked sessions silently)
            getCurrentUser()
                .then((response) => {
                    if (!response.data) {
                        clearCache();
                        clearAuthToken();
                        window.location.href = '/admin/login';
                    }
                })
                .catch(() => {
                    clearCache();
                    clearAuthToken();
                    window.location.href = '/admin/login';
                });
            return;
        }

        // Slow path: no cache — check auth with full blocking call
        checkAuth();
    }, [isHydrated]); // intentionally omit stable function refs — checkAuth is defined in same scope

    const checkAuth = async () => {
        try {
            const response = await getCurrentUser();
            if (response.data) {
                cacheAuth(true);
                setIsAuthenticated(true);
            } else {
                clearCache();
                setIsAuthenticated(false);
                clearAuthToken();
                window.location.href = '/admin/login';
            }
        } catch (error) {
            logger.error('Authentication check failed:', { error: error });
            clearCache();
            setIsAuthenticated(false);
            clearAuthToken();
            window.location.href = '/admin/login';
        } finally {
            setIsLoading(false);
        }
    };

    // SSR / pre-hydration: show structured skeleton (not a spinner)
    if (!isHydrated || isLoading) {
        return <AdminSkeleton />;
    }

    if (!isAuthenticated) {
        return null;
    }

    return <>{children}</>;
}
