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
    // Check if we're in production without backend API
    const isProduction = import.meta.env.PROD;
    const hasBackend = !import.meta.env.VITE_API_URL || import.meta.env.VITE_API_URL !== 'undefined';
    
    if (isProduction && !hasBackend) {
      // Production without backend - show admin unavailable message
      setIsAuthenticated(false);
      setIsLoading(false);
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

  // Check if we're in production without backend API
  const isProduction = import.meta.env.PROD;
  const hasBackend = !import.meta.env.VITE_API_URL || import.meta.env.VITE_API_URL !== 'undefined';
  
  if (isProduction && !hasBackend) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="max-w-md p-8 bg-white rounded-lg shadow-lg text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Admin Panel Unavailable</h2>
          <p className="text-gray-600 mb-6">
            The admin panel is not available in this demo. Please contact the administrator for access to the full system.
          </p>
          <button
            onClick={() => window.location.href = '/'}
            className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
          >
            Return to Home
          </button>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null; // Will redirect in the checkAuth function
  }

  return <>{children}</>;
}
