import { ErrorBoundary } from './ErrorBoundary';

interface AdminLayoutProps {
    children: React.ReactNode;
}

export default function AdminLayout({ children }: AdminLayoutProps) {
    return (
        <div className="min-h-screen bg-[#F4F6F8]">
            <ErrorBoundary>
                <main className="relative z-10">
                    <ErrorBoundary
                        resetOnPropsChange={true}
                        onError={(error, errorInfo) => {
                            console.error('Admin Error Boundary:', { error, errorInfo });
                        }}
                    >
                        {children}
                    </ErrorBoundary>
                </main>
            </ErrorBoundary>
        </div>
    );
}
