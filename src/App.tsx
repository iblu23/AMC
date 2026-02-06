import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { useEffect, useState, lazy, Suspense } from 'react';
import { HelmetProvider } from 'react-helmet-async';
import LandingHeader from './components/LandingHeader';
import Footer from './components/Footer';
import Partners from './components/Partners';
import { ErrorBoundary } from './components/ErrorBoundary';
import PremiumBackground from './components/3d/PremiumBackground';
import LoadingOverlay from './components/LoadingOverlay';
import ProtectedRoute from './components/ProtectedRoute';

// Lazy load all pages for better code splitting
const Home = lazy(() => import('./pages/Home'));
const OurCenter = lazy(() => import('./pages/OurCenter'));
const StaffPage = lazy(() => import('./pages/Staff'));
const Procedures = lazy(() => import('./pages/Procedures'));
const ForPatients = lazy(() => import('./pages/ForPatients'));
const PriceList = lazy(() => import('./pages/PriceList'));
const Gallery = lazy(() => import('./pages/Gallery'));
const Contact = lazy(() => import('./pages/Contact'));
const NewsPage = lazy(() => import('./pages/NewsPage'));
const ApiDemo = lazy(() => import('./components/ApiDemo'));
const AdminLogin = lazy(() => import('./pages/admin/AdminLogin'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const BookingPage = lazy(() => import('./pages/Booking'));
const Consultation = lazy(() => import('./pages/Consultation'));
const ThemeEditor = lazy(() => import('./pages/ThemeEditor'));

// React 19 optimizes this automatically
const ScrollToTop = () => {
    const { pathname } = useLocation();

    // Scroll to top on route change with improved timing
    useEffect(() => {
        // Use requestAnimationFrame for better performance
        const scrollToTop = () => {
            requestAnimationFrame(() => {
                window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
            });
        };
        scrollToTop();
    }, [pathname]);

    // Scroll to top on initial page load/reload
    useEffect(() => {
        // Disable browser's scroll restoration
        if ('scrollRestoration' in window.history) {
            window.history.scrollRestoration = 'manual';
        }
        // Force scroll to top
        requestAnimationFrame(() => {
            window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
        });
    }, []);

    return null;
};

ScrollToTop.displayName = 'ScrollToTop';

// Component to conditionally render header
function ConditionalHeader() {
    const location = useLocation();
    const isAdminRoute = location.pathname.startsWith('/admin');
    const isThemeEditor = location.pathname === '/theme-editor';

    if (isAdminRoute || isThemeEditor) {
        return null;
    }

    return <LandingHeader />;
}

// Component to conditionally render Partners and Footer
function PublicContent({ children }: { children: React.ReactNode }) {
    const location = useLocation();
    const isAdminRoute = location.pathname.startsWith('/admin');
    const isThemeEditor = location.pathname === '/theme-editor';

    return (
        <>
            {children}
            {!isAdminRoute && !isThemeEditor && <Partners />}
            {!isAdminRoute && !isThemeEditor && <Footer />}
        </>
    );
}

function App() {
    const [isInitialLoading, setIsInitialLoading] = useState(true);

    useEffect(() => {
        // Minimum display time to prevent flashing
        const minDisplayTime = 1500;
        const startTime = Date.now();

        const handleLoad = () => {
            const elapsedTime = Date.now() - startTime;
            const remainingTime = Math.max(0, minDisplayTime - elapsedTime);

            // Ensure minimum display time and wait for document ready
            window.setTimeout(() => {
                if (document.readyState === 'complete') {
                    setIsInitialLoading(false);
                } else {
                    // If document not ready, wait for it
                    window.addEventListener('load', () => setIsInitialLoading(false), {
                        once: true,
                    });
                }
            }, remainingTime);
        };

        // Check if already loaded
        if (document.readyState === 'complete') {
            handleLoad();
        } else {
            window.addEventListener('load', handleLoad, { once: true });
        }

        return () => {
            window.removeEventListener('load', handleLoad);
        };
    }, []);

    return (
        <HelmetProvider>
            <ErrorBoundary>
                <BrowserRouter>
                    <ScrollToTop />
                    <LoadingOverlay isVisible={isInitialLoading} />
                    <a
                        href="#main-content"
                        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-6 focus:py-3 focus:bg-primary focus:text-white focus:rounded-full focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
                    >
                        Skip to main content
                    </a>
                    <div className="min-h-screen bg-transparent text-foreground selection:bg-primary/20 selection:text-primary transition-colors duration-300 relative">
                        <ErrorBoundary
                            fallback={
                                <div className="fixed inset-0 -z-10 bg-gradient-to-br from-[#d5c8bc] via-[#e0d5cc] to-[#ffffff] overflow-hidden">
                                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,#B29B89_0%,transparent_50%)] opacity-30"></div>
                                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_80%,#ffffff_0%,transparent_50%)] opacity-40"></div>
                                </div>
                            }
                        >
                            <PremiumBackground />
                        </ErrorBoundary>
                        <ConditionalHeader />
                        <main id="main-content" tabIndex={-1} className="relative z-10">
                            <ErrorBoundary
                                resetOnPropsChange={true}
                                onError={(error, errorInfo) => {
                                    // Enhanced error reporting for production
                                    console.error('App Error Boundary:', { error, errorInfo });
                                }}
                            >
                                <Suspense fallback={<LoadingOverlay />}>
                                    <PublicContent>
                                        <Routes>
                                            {/* Admin routes - clean layout without header/footer */}
                                            <Route path="/admin/login" element={<AdminLogin />} />
                                            <Route
                                                path="/admin"
                                                element={
                                                    <ProtectedRoute>
                                                        <AdminDashboard />
                                                    </ProtectedRoute>
                                                }
                                            />

                                            {/* Public routes - with header/footer */}
                                            <Route path="/" element={<Home />} />
                                            <Route path="/nasze-centrum" element={<OurCenter />} />
                                            <Route path="/zespol" element={<StaffPage />} />
                                            <Route path="/zabiegi" element={<Procedures />} />
                                            <Route
                                                path="/dla-pacjentow"
                                                element={<ForPatients />}
                                            />
                                            <Route path="/cennik" element={<PriceList />} />
                                            <Route path="/aktualnosci" element={<NewsPage />} />
                                            <Route path="/galeria" element={<Gallery />} />
                                            <Route path="/kontakt" element={<Contact />} />
                                            <Route path="/api-demo" element={<ApiDemo />} />
                                            <Route path="/rezerwacja" element={<BookingPage />} />
                                            <Route path="/konsultacja" element={<Consultation />} />
                                            <Route path="/konsultacje" element={<Consultation />} />
                                            <Route path="/theme-editor" element={<ThemeEditor />} />

                                            {/* Fallback */}
                                            <Route path="*" element={<Home />} />
                                        </Routes>
                                    </PublicContent>
                                </Suspense>
                            </ErrorBoundary>
                        </main>
                    </div>
                </BrowserRouter>
            </ErrorBoundary>
        </HelmetProvider>
    );
}

export default App;
