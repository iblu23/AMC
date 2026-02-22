import { useState, useEffect, lazy, Suspense } from 'react';
import dynamic from 'next/dynamic';
import { adminApi } from '../../services/adminApi';
import { useTranslation } from 'react-i18next';
import {
    LayoutDashboard,
    Users,
    Newspaper,
    Image,
    Calendar,
    Settings,
    DollarSign,
    Stethoscope,
    UserCheck,
    Type,
    Lock,
    Menu,
    X,
    Bot,
    Star,
} from 'lucide-react';

// Shell always loaded
import AdminLayout from '../../components/AdminLayout';

// Lazy load all admin tabs — only the active tab's chunk is loaded
const Dashboard = lazy(() => import('./Dashboard'));
const StaffManager = lazy(() => import('./StaffManager'));
const NewsManager = lazy(() => import('./NewsManager'));
const ImageManager = lazy(() => import('./ImageManager'));
const BookingManager = lazy(() => import('./BookingManager'));
const ServiceManager = lazy(() => import('./ServiceManager'));
const PriceManager = lazy(() => import('./PriceManager'));
const ProceduresManager = lazy(() => import('./ProceduresManager'));
const PatientsManager = dynamic(() => import('./PatientsManager'), {
    ssr: false,
    loading: () => (
        <div className="space-y-4" aria-busy="true">
            <div className="h-12 rounded-xl animate-pulse bg-gradient-to-r from-purple-100 via-purple-50 to-amber-50" />
            <div className="h-40 rounded-xl animate-pulse bg-gradient-to-r from-purple-50 via-white to-amber-50" />
            <div className="h-40 rounded-xl animate-pulse bg-gradient-to-r from-purple-50 via-white to-amber-50" />
        </div>
    ),
});
const FontManager = lazy(() => import('./FontManager'));
const GallerySectionsManager = lazy(() => import('./GallerySectionsManager'));
const AccountSettings = lazy(() => import('./AccountSettings'));
const ChatbotManager = lazy(() => import('./ChatbotManager'));
const TestimonialsManager = lazy(() => import('./TestimonialsManager'));

type TabType =
    | 'dashboard'
    | 'staff'
    | 'news'
    | 'images'
    | 'bookings'
    | 'services'
    | 'prices'
    | 'procedures'
    | 'patients'
    | 'fonts'
    | 'gallery-sections'
    | 'chatbot'
    | 'testimonials'
    | 'settings';

interface DashboardStats {
    bookings: {
        total: number;
        pending: number;
        confirmed: number;
        completed: number;
        today: number;
    };
    revenue: {
        total: number;
        last30Days: number;
        last7Days: number;
    };
    counts: {
        staff: number;
        news: number;
        services: number;
        procedures: number;
        patients: number;
    };
    patientBookings: {
        total: number;
        pending: number;
        confirmed: number;
    };
    recentBookings: Array<{
        id: number;
        booking_reference: string;
        customer_name: string;
        booking_date: string;
        booking_time: string;
        status: string;
        amount: number;
        staff_name?: string;
        service_name?: string;
    }>;
    upcomingToday: Array<{
        id: number;
        booking_reference: string;
        customer_name: string;
        booking_time: string;
        status: string;
        staff_name?: string;
        service_name?: string;
    }>;
    bookingsByCategory: Array<{
        category: string;
        count: number;
        revenue: number;
    }>;
}

export default function AdminDashboard() {
    const { t } = useTranslation();
    const [activeTab, setActiveTab] = useState<TabType>('dashboard');
    const [user, setUser] = useState<{
        id?: number;
        name: string;
        email: string;
        role: string;
    } | null>(null);
    const [stats, setStats] = useState<DashboardStats>({
        bookings: { total: 0, pending: 0, confirmed: 0, completed: 0, today: 0 },
        revenue: { total: 0, last30Days: 0, last7Days: 0 },
        counts: { staff: 0, news: 0, services: 0, procedures: 0, patients: 0 },
        patientBookings: { total: 0, pending: 0, confirmed: 0 },
        recentBookings: [],
        upcomingToday: [],
        bookingsByCategory: [],
    });
    const [loading, setLoading] = useState(true);
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [revenueReport, setRevenueReport] = useState<{
        dailyRevenue: { date: string; bookings: number; revenue: number }[];
        categoryRevenue: { category: string; bookings: number; revenue: number }[];
        staffRevenue: { staff_name: string; bookings: number; revenue: number }[];
    } | null>(null);

    useEffect(() => {
        loadDashboard();

        // Timeout safeguard - force stop loading after 10 seconds
        const timeoutId = setTimeout(() => {
            setLoading(false);
        }, 10000);

        return () => clearTimeout(timeoutId);
    }, []);

    useEffect(() => {
        // Handle hash-based navigation
        const handleHashChange = () => {
            const hash = window.location.hash.slice(1);
            if (
                hash &&
                [
                    'staff',
                    'news',
                    'images',
                    'bookings',
                    'services',
                    'prices',
                    'procedures',
                    'patients',
                    'fonts',
                    'gallery-sections',
                    'chatbot',
                    'testimonials',
                    'settings',
                ].includes(hash)
            ) {
                setActiveTab(hash as TabType);
            }
        };

        handleHashChange();
        window.addEventListener('hashchange', handleHashChange);
        return () => window.removeEventListener('hashchange', handleHashChange);
    }, []);

    const loadDashboard = async () => {
        try {
            const userResponse = await adminApi.getCurrentUser();
            if (userResponse.data) {
                setUser(userResponse.data);
            } else {
                window.location.href = '/admin/login';
                return;
            }

            const dashboardStats = await adminApi.getDashboardStats();
            if (dashboardStats.data) {
                setStats(dashboardStats.data);
            }

            // Fetch detailed revenue report
            try {
                const revenueResponse = await adminApi.getRevenueReport('30days');
                if (revenueResponse.data) {
                    setRevenueReport(revenueResponse.data);
                }
            } catch {
                // Revenue report is optional — don't block dashboard load
                console.warn('Revenue report unavailable');
            }
        } catch (error) {
            console.error('Failed to load dashboard:', error);
            // Fallback to default stats instead of redirecting
            setStats({
                bookings: { total: 0, pending: 0, confirmed: 0, completed: 0, today: 0 },
                revenue: { total: 0, last30Days: 0, last7Days: 0 },
                counts: { staff: 0, news: 0, services: 0, procedures: 0, patients: 0 },
                patientBookings: { total: 0, pending: 0, confirmed: 0 },
                recentBookings: [],
                upcomingToday: [],
                bookingsByCategory: [],
            });

            // Provide specific error message based on error type
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            if (errorMessage.includes('401') || errorMessage.includes('Unauthorized')) {
                alert('Session expired. Please log in again.');
                adminApi.clearToken();
                window.location.href = '/admin/login';
            } else {
                alert(
                    t('admin.dashboard.loadFailed') +
                        '\n\n' +
                        t('admin.dashboard.errorLabel') +
                        ' ' +
                        errorMessage
                );
            }
        } finally {
            setLoading(false);
        }
    };

    const handleLogout = () => {
        adminApi.clearToken();
        window.location.href = '/admin/login';
    };

    const navItems = [
        { id: 'dashboard' as TabType, label: t('admin.nav.dashboard'), icon: LayoutDashboard },
        { id: 'bookings' as TabType, label: t('admin.nav.bookings'), icon: Calendar },
        { id: 'patients' as TabType, label: t('admin.nav.patients'), icon: UserCheck },
        { id: 'staff' as TabType, label: t('admin.nav.staff'), icon: Users },
        { id: 'procedures' as TabType, label: t('admin.nav.procedures'), icon: Stethoscope },
        { id: 'prices' as TabType, label: t('admin.nav.prices'), icon: DollarSign },
        { id: 'services' as TabType, label: t('admin.nav.services'), icon: Settings },
        { id: 'news' as TabType, label: t('admin.nav.news'), icon: Newspaper },
        { id: 'images' as TabType, label: t('admin.nav.gallery'), icon: Image },
        {
            id: 'gallery-sections' as TabType,
            label: t('admin.nav.gallerySections'),
            icon: Image,
        },
        { id: 'fonts' as TabType, label: t('admin.nav.fonts'), icon: Type },
        { id: 'chatbot' as TabType, label: t('admin.nav.chatbot'), icon: Bot },
        { id: 'testimonials' as TabType, label: t('admin.nav.testimonials'), icon: Star },
        { id: 'settings' as TabType, label: t('admin.nav.account'), icon: Lock },
    ];

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-100">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
            </div>
        );
    }

    if (!user) {
        // Redirect to login if no user is loaded
        window.location.href = '/admin/login';
        return null;
    }

    const handleNavClick = (tabId: TabType) => {
        setActiveTab(tabId);
        setSidebarOpen(false);
    };

    return (
        <AdminLayout>
            <div className="min-h-screen bg-gray-100 flex">
                {/* Mobile Header */}
                <div className="lg:hidden fixed top-0 left-0 right-0 z-40 bg-white shadow-sm px-4 py-3 flex items-center justify-between">
                    <button
                        onClick={() => setSidebarOpen(true)}
                        className="p-2 rounded-lg hover:bg-gray-100 text-gray-600"
                        aria-label={t('admin.common.openMenu')}
                    >
                        <Menu size={24} />
                    </button>
                    <span className="font-semibold text-gray-900">{t('admin.common.title')}</span>
                    <div className="w-10" />
                </div>

                {/* Mobile Overlay */}
                {sidebarOpen && (
                    <div
                        className="lg:hidden fixed inset-0 z-40 bg-black/50 transition-opacity"
                        onClick={() => setSidebarOpen(false)}
                    />
                )}

                {/* Sidebar */}
                <aside
                    className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-white shadow-lg flex flex-col transform transition-transform duration-300 ease-in-out ${
                        sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
                    }`}
                >
                    {/* Mobile Close Button */}
                    <div className="lg:hidden flex items-center justify-between p-4 border-b">
                        <span className="font-semibold text-gray-900">
                            {t('admin.common.menu')}
                        </span>
                        <button
                            onClick={() => setSidebarOpen(false)}
                            className="p-2 rounded-lg hover:bg-gray-100 text-gray-600"
                            aria-label={t('admin.common.closeMenu')}
                        >
                            <X size={20} />
                        </button>
                    </div>

                    <nav className="flex-1 p-4 space-y-1 pt-4 lg:pt-6 overflow-y-auto">
                        {navItems.map((item) => (
                            <button
                                key={item.id}
                                onClick={() => handleNavClick(item.id)}
                                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                                    activeTab === item.id
                                        ? 'bg-purple-100 text-purple-700'
                                        : 'hover:bg-gray-100 text-gray-600'
                                }`}
                            >
                                <item.icon size={20} />
                                <span>{item.label}</span>
                            </button>
                        ))}
                    </nav>

                    <div className="p-4 border-t">
                        {user && (
                            <div className="flex flex-col lg:flex-row items-start lg:items-center gap-2 lg:space-x-4">
                                <span className="text-sm text-gray-600 truncate max-w-[180px]">
                                    {user.name || user.email}
                                </span>
                                <button
                                    onClick={handleLogout}
                                    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm w-full lg:w-auto"
                                >
                                    {t('admin.common.logout')}
                                </button>
                            </div>
                        )}
                    </div>
                </aside>

                {/* Main Content */}
                <main className="flex-1 p-4 lg:p-8 overflow-auto pt-16 lg:pt-8">
                    <Suspense
                        fallback={
                            <div className="flex justify-center py-12">
                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600" />
                            </div>
                        }
                    >
                        {activeTab === 'dashboard' && (
                            <Dashboard stats={stats} revenueReport={revenueReport} />
                        )}
                        {activeTab === 'staff' && <StaffManager />}
                        {activeTab === 'news' && <NewsManager />}
                        {activeTab === 'images' && <ImageManager />}
                        {activeTab === 'bookings' && <BookingManager />}
                        {activeTab === 'services' && <ServiceManager />}
                        {activeTab === 'prices' && <PriceManager />}
                        {activeTab === 'procedures' && <ProceduresManager />}
                        {activeTab === 'patients' && <PatientsManager />}
                        {activeTab === 'fonts' && <FontManager />}
                        {activeTab === 'gallery-sections' && <GallerySectionsManager />}
                        {activeTab === 'chatbot' && <ChatbotManager />}
                        {activeTab === 'testimonials' && <TestimonialsManager />}
                        {activeTab === 'settings' && <AccountSettings />}
                    </Suspense>
                </main>
            </div>
        </AdminLayout>
    );
}
