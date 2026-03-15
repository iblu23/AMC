import { logger } from '@/lib/client-logger';
import { ErrorBoundary } from './ErrorBoundary';
import AdminCacheNotice from './admin/AdminCacheNotice';

interface AdminLayoutProps {
    children: React.ReactNode;
}

export default function AdminLayout({ children }: AdminLayoutProps) {
    return (
        <div className="min-h-screen bg-[#F4F6F8]">
            <AdminCacheNotice />
            <ErrorBoundary>
                <main className="relative z-10">
                    <ErrorBoundary
                        resetOnPropsChange={true}
                        onError={(error, errorInfo) => {
                            logger.error('Admin Error Boundary:', { error, errorInfo });
                        }}
                    >
                        {children}
                    </ErrorBoundary>
                </main>
            </ErrorBoundary>
        </div>
    );
}
