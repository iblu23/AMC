import { useState, useEffect } from 'react';
import { clearAuthToken, getCurrentUser } from '@/domains/auth/services/client';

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
            const response = await getCurrentUser();
            if (response.data) {
                setIsAuthenticated(true);
            } else {
                setIsAuthenticated(false);
                // Clear any invalid token
                clearAuthToken();
                // Redirect to login
                window.location.href = '/admin/login';
            }
        } catch (error) {
            console.error('Authentication check failed:', error);
            setIsAuthenticated(false);
            clearAuthToken();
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
