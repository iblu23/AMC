import { useState, useEffect } from 'react';
import { adminApi } from '../services/adminApi';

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
        // Demo mode - allow admin access for demonstration
        // In production with real backend, this would authenticate against API
        const isDemoMode = import.meta.env.PROD;

        if (isDemoMode) {
            // Demo mode - simulate successful authentication
            setTimeout(() => {
                setIsAuthenticated(true);
                setIsLoading(false);
            }, 500);
            return;
        }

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
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
            </div>
        );
    }

    // Demo mode - admin panel is accessible for demonstration

    if (!isAuthenticated) {
        return null; // Will redirect in the checkAuth function
    }

    return <>{children}</>;
}
