'use client';

/** NEXT.JS PREP: [Status: REPLACE]
 * Replace with middleware.ts auth check for /admin/* routes.
 * Or use app/admin/layout.tsx with server-side JWT verification.
 * SEE: next-skeletons/src/app/admin/layout.tsx
 */
import { useState, useEffect } from 'react';
import { adminApi } from '@/services/adminApi';

interface ProtectedRouteProps {
    children: React.ReactNode;
}

export default function ProtectedRoute({ children }: ProtectedRouteProps) {
    const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        checkAuth();
    }, []);

    const checkAuth = async () => {
        try {
            const response = await adminApi.getCurrentUser();
            if (response.data) {
                setIsAuthenticated(true);
            } else {
                setIsAuthenticated(false);
                // Clear any invalid token
                adminApi.clearToken();
                // Redirect to login
                window.location.href = '/admin/login';
            }
        } catch (error) {
            console.error('Authentication check failed:', error);
            setIsAuthenticated(false);
            adminApi.clearToken();
            window.location.href = '/admin/login';
        } finally {
            setIsLoading(false);
        }
    };

    if (isLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-100">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            </div>
        );
    }

    // Demo mode - admin panel is accessible for demonstration

    if (!isAuthenticated) {
        return null; // Will redirect in the checkAuth function
    }

    return <>{children}</>;
}
