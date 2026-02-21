/** NEXT.JS PREP: [Status: REPLACE]
 * This file is the Vite SPA router. In Next.js, it is replaced by:
 * - File-based routing in app/[locale]/*.tsx
 * - app/[locale]/layout.tsx (header, footer, partners, chat widget)
 * - app/layout.tsx (providers, error boundary, analytics)
 * 
 * BLOCKERS:
 * - BrowserRouter → REMOVE (Next.js handles routing)
 * - Routes/Route → REMOVE (file-based routing)
 * - useLocation → usePathname() from next/navigation
 * - useNavigate → useRouter() from next/navigation
 * - AnimatePresence page transitions → app/template.tsx or client wrapper
 * - lazyWithChunkRetry → REMOVE (Next.js auto-splits and retries)
 * - ScrollToTop → REMOVE (Next.js scrolls to top by default)
 * - HelmetProvider → REMOVE (use generateMetadata())
 * - ConditionalHeader → Move to app/[locale]/layout.tsx
 * - PublicContent (Partners+Footer) → Move to app/[locale]/layout.tsx
 * - ConditionalChatWidget → Move to app/[locale]/layout.tsx
 * - PremiumBackground → dynamic(() => import(...), { ssr: false }) in layout
 * - Analytics/SpeedInsights → Keep in app/layout.tsx
 * 
 * ROUTE MAP (current → Next.js):
 * / → app/[locale]/page.tsx
 * /nasze-centrum → app/[locale]/nasze-centrum/page.tsx
 * /zespol → app/[locale]/zespol/page.tsx
 * /zabiegi → app/[locale]/zabiegi/page.tsx
 * /dla-pacjentow → app/[locale]/dla-pacjentow/page.tsx
 * /cennik → app/[locale]/cennik/page.tsx
 * /aktualnosci → app/[locale]/aktualnosci/page.tsx
 * /galeria → app/[locale]/galeria/page.tsx
 * /kontakt → app/[locale]/kontakt/page.tsx
 * /rezerwacja → app/[locale]/rezerwacja/page.tsx
 * /konsultacja → app/[locale]/konsultacja/page.tsx
 * /admin/login → app/admin/login/page.tsx
 * /admin → app/admin/page.tsx (with layout auth check)
 */
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { useEffect, useState, lazy, Suspense } from 'react';
import { HelmetProvider } from 'react-helmet-async';
import { AnimatePresence, motion } from 'framer-motion';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import LandingHeader from './components/LandingHeader';
import { ErrorBoundary } from './components/ErrorBoundary';
import LoadingOverlay from './components/LoadingOverlay';
import ProtectedRoute from './components/ProtectedRoute';
import {
    PageSkeleton,
    HomeSkeleton,
    GallerySkeleton,
    AdminSkeleton,
} from './components/SkeletonLoader';

// Detect stale JS chunks after a new Vercel deployment and force a one-time hard reload.
// Guards against infinite reload loops via sessionStorage flag.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function lazyWithChunkRetry(importFn: () => Promise<{ default: any }>) {
    return lazy(() =>
        importFn().catch((err: unknown) => {
            const isChunkError =
                err instanceof Error &&
                (err.message.includes('Failed to fetch dynamically imported module') ||
                    err.message.includes('Importing a module script failed') ||
                    err.message.includes('error loading dynamically imported module'));

            if (isChunkError) {
                const reloadKey = 'chunk_reload_attempted';
                if (!sessionStorage.getItem(reloadKey)) {
                    sessionStorage.setItem(reloadKey, '1');
                    window.location.reload();
                    return new Promise(() => {});
                }
            }
            throw err;
        })
    );
}

// Lazy load heavy shell components to keep initial bundle lean
const PremiumBackground = lazyWithChunkRetry(() => import('./components/3d/PremiumBackground'));
const Partners = lazyWithChunkRetry(() => import('./components/Partners'));
const Footer = lazyWithChunkRetry(() => import('./components/Footer'));

// Lazy load all pages for better code splitting
const Home = lazyWithChunkRetry(() => import('./pages/Home'));
const OurCenter = lazyWithChunkRetry(() => import('./pages/OurCenter'));
const StaffPage = lazyWithChunkRetry(() => import('./pages/Staff'));
const Procedures = lazyWithChunkRetry(() => import('./pages/Procedures'));
const ForPatients = lazyWithChunkRetry(() => import('./pages/ForPatients'));
const PriceList = lazyWithChunkRetry(() => import('./pages/PriceList'));
const Gallery = lazyWithChunkRetry(() => import('./pages/Gallery'));
const Contact = lazyWithChunkRetry(() => import('./pages/Contact'));
const NewsPage = lazyWithChunkRetry(() => import('./pages/NewsPage'));
const ApiDemo = lazyWithChunkRetry(() => import('./components/ApiDemo'));
const AdminLogin = lazyWithChunkRetry(() => import('./pages/admin/AdminLogin'));
const AdminDashboard = lazyWithChunkRetry(() => import('./pages/admin/AdminDashboard'));
const BookingPage = lazyWithChunkRetry(() => import('./pages/Booking'));
const Consultation = lazyWithChunkRetry(() => import('./pages/Consultation'));
const ChatWidget = lazyWithChunkRetry(() => import('./components/ChatWidget'));

// Hardware-accelerated page transition variants (transform + opacity only, zero reflow)
const pageVariants = {
    initial: {
        opacity: 0,
        y: 8,
    },
    animate: {
        opacity: 1,
        y: 0,
        transition: {
            duration: 0.3,
            ease: [0.22, 1, 0.36, 1] as [number, number, number, number],
        },
    },
    exit: {
        opacity: 0,
        y: -8,
        transition: {
            duration: 0.2,
            ease: [0.4, 0, 1, 1] as [number, number, number, number],
        },
    },
};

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

        // Prefetch adjacent routes after navigation settles
        import('./utils/prefetchRoutes').then(({ prefetchAdjacentRoutes }) => {
            prefetchAdjacentRoutes(pathname);
        });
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
    if (isAdminRoute) {
        return null;
    }

    return <LandingHeader />;
}

// Component to conditionally render Partners and Footer (lazy-loaded, non-blocking)
function PublicContent({ children }: { children: React.ReactNode }) {
    const location = useLocation();
    const isAdminRoute = location.pathname.startsWith('/admin');
    return (
        <>
            {children}
            {!isAdminRoute && (
                <Suspense fallback={null}>
                    <Partners />
                </Suspense>
            )}
            {!isAdminRoute && (
                <Suspense fallback={null}>
                    <Footer />
                </Suspense>
            )}
        </>
    );
}

// Conditionally render chat widget only on public pages
function ConditionalChatWidget() {
    const location = useLocation();
    const isAdminRoute = location.pathname.startsWith('/admin');
    if (isAdminRoute) {
        return null;
    }

    return <ChatWidget />;
}

// Route-specific skeleton fallback selector
function getRouteSkeleton(pathname: string) {
    if (pathname === '/') return <HomeSkeleton />;
    if (pathname === '/galeria') return <GallerySkeleton />;
    if (pathname.startsWith('/admin')) return <AdminSkeleton />;
    return <PageSkeleton />;
}

// Animated routes wrapper using AnimatePresence for seamless page transitions
function AnimatedRoutes() {
    const location = useLocation();

    return (
        <AnimatePresence mode="wait" initial={false}>
            <motion.div
                key={location.pathname}
                variants={pageVariants}
                initial="initial"
                animate="animate"
                exit="exit"
                style={{ willChange: 'opacity, transform', backfaceVisibility: 'hidden' }}
            >
                <ErrorBoundary
                    resetOnPropsChange={true}
                    onError={(error, errorInfo) => {
                        console.error('Route Error Boundary:', { error, errorInfo });
                    }}
                >
                    <Suspense fallback={getRouteSkeleton(location.pathname)}>
                        <PublicContent>
                            <Routes location={location}>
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
                                <Route path="/dla-pacjentow" element={<ForPatients />} />
                                <Route path="/cennik" element={<PriceList />} />
                                <Route path="/aktualnosci" element={<NewsPage />} />
                                <Route path="/galeria" element={<Gallery />} />
                                <Route path="/kontakt" element={<Contact />} />
                                <Route path="/api-demo" element={<ApiDemo />} />
                                <Route path="/rezerwacja" element={<BookingPage />} />
                                <Route path="/konsultacja" element={<Consultation />} />
                                <Route path="/konsultacje" element={<Consultation />} />

                                {/* Fallback */}
                                <Route path="*" element={<Home />} />
                            </Routes>
                        </PublicContent>
                    </Suspense>
                </ErrorBoundary>
            </motion.div>
        </AnimatePresence>
    );
}

function App() {
    const [isInitialLoading, setIsInitialLoading] = useState(true);

    useEffect(() => {
        // Hide overlay on next frame after React mounts — no artificial delay.
        // Using rAF ensures the first meaningful paint has occurred before hiding.
        const raf = requestAnimationFrame(() => {
            setIsInitialLoading(false);
        });
        return () => cancelAnimationFrame(raf);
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
                            onError={(error, errorInfo) => {
                                console.error(
                                    '🔴 PremiumBackground crashed:',
                                    error.message,
                                    error.stack,
                                    errorInfo.componentStack
                                );
                            }}
                            fallback={
                                <div className="fixed inset-0 -z-10 bg-gradient-to-br from-accent via-muted to-background overflow-hidden">
                                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,hsl(var(--primary))_0%,transparent_50%)] opacity-30"></div>
                                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_80%,#ffffff_0%,transparent_50%)] opacity-40"></div>
                                </div>
                            }
                        >
                            <Suspense
                                fallback={
                                    <div className="fixed inset-0 -z-10 bg-gradient-to-br from-accent via-muted to-background overflow-hidden">
                                        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,hsl(var(--primary))_0%,transparent_50%)] opacity-30"></div>
                                        <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_80%,#ffffff_0%,transparent_50%)] opacity-40"></div>
                                    </div>
                                }
                            >
                                <PremiumBackground />
                            </Suspense>
                        </ErrorBoundary>
                        <ConditionalHeader />
                        <main id="main-content" tabIndex={-1} className="relative z-10">
                            <AnimatedRoutes />
                        </main>
                        <Suspense fallback={null}>
                            <ConditionalChatWidget />
                        </Suspense>
                        <Analytics />
                        <SpeedInsights />
                    </div>
                </BrowserRouter>
            </ErrorBoundary>
        </HelmetProvider>
    );
}

export default App;
