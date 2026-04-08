'use client';

import { logger } from '@/lib/client-logger';
import { useState, useEffect, lazy, Suspense, useCallback } from 'react';
import dynamic from 'next/dynamic';
import NextImage from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { adminApi } from '../../services/adminApi';
import { useTranslation } from 'react-i18next';
import _logo from '../../../icons/logo.png';
const logo = typeof _logo === 'string' ? _logo : (_logo as { src: string }).src;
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
    Lock,
    Menu,
    X,
    Bot,
    Star,
    BarChart3,
    FileText,
    Globe,
    ScrollText,
    Shield,
    Mail,
} from 'lucide-react';

// Shell always loaded
import AdminLayout from '../../components/AdminLayout';

// Lazy load all admin tabs — only the active tab's chunk is loaded
const Dashboard = lazy(() => import('./Dashboard'));
const WebAnalyticsDashboard = lazy(() => import('./WebAnalyticsDashboard'));
const StaffManager = lazy(() => import('./StaffManager'));
const NewsManager = lazy(() => import('./NewsManager'));
const ImageManager = lazy(() => import('./ImageManager'));
const BookingManager = lazy(() => import('./BookingManager'));
const ClientMessagesManager = lazy(() => import('./ClientMessagesManager'));
const ServiceManager = lazy(() => import('./ServiceManager'));
const PriceManager = lazy(() => import('./PriceManagerUnified'));
const ProceduresManager = lazy(() => import('./ProceduresManager'));
const PatientsManager = dynamic(() => import('./PatientsManager'), {
    ssr: false,
    loading: () => (
        <div className="space-y-4" aria-busy="true">
            <div className="h-12 rounded-xl animate-pulse bg-[#EAF1FB]/60" />
            <div className="h-40 rounded-xl animate-pulse bg-[#F7F9FB]" />
            <div className="h-40 rounded-xl animate-pulse bg-[#F7F9FB]" />
        </div>
    ),
});
const GallerySectionsManager = lazy(() => import('./GallerySectionsManager'));
const AccountSettings = lazy(() => import('./AccountSettings'));
const AdminUsersManager = lazy(() => import('./AdminUsersManager'));
const ChatbotManager = lazy(() => import('./ChatbotManager'));
const AgentPlatformManager = lazy(() => import('./AgentPlatformManager'));
const TestimonialsManager = lazy(() => import('./TestimonialsManager'));
const PatientContentManager = lazy(() => import('./PatientContentManager'));
const LocalSeoManager = lazy(() => import('./LocalSeoManager'));
const MedievalTravelAdminClient = lazy(
    () => import('@/app/admin/medieval-travel/MedievalTravelAdminClient')
);

type TabType =
    | 'dashboard'
    | 'analytics'
    | 'staff'
    | 'news'
    | 'images'
    | 'bookings'
    | 'client-messages'
    | 'services'
    | 'prices'
    | 'procedures'
    | 'patients'
    | 'patient-content'
    | 'local-seo'
    | 'medieval-travel'
    | 'gallery-sections'
    | 'admin-users'
    | 'chatbot'
    | 'agent-platform'
    | 'testimonials'
    | 'settings';

const VALID_TABS: readonly TabType[] = [
    'dashboard',
    'analytics',
    'staff',
    'news',
    'images',
    'bookings',
    'client-messages',
    'services',
    'prices',
    'procedures',
    'patients',
    'patient-content',
    'local-seo',
    'medieval-travel',
    'gallery-sections',
    'admin-users',
    'chatbot',
    'agent-platform',
    'testimonials',
    'settings',
];

const REQUIRED_SCHEMA_TABS: ReadonlySet<TabType> = new Set([
    'local-seo',
    'procedures',
    'staff',
    'news',
]);

function parseTabFromHash(hashValue: string): TabType | null {
    const normalized = hashValue.replace(/^#/, '');
    if (!normalized) {
        return null;
    }

    return (VALID_TABS as readonly string[]).includes(normalized) ? (normalized as TabType) : null;
}

const TAB_SEO_CONFIG: Record<TabType, { name: string; description: string; seoFocus: boolean }> = {
    dashboard: {
        name: 'Dashboard Overview',
        description: 'Operational overview with booking and performance summaries.',
        seoFocus: false,
    },
    analytics: {
        name: 'Analytics',
        description: 'Website and conversion analytics monitoring module.',
        seoFocus: false,
    },
    staff: {
        name: 'Staff Management',
        description: 'Team profile management including SEO and canonical configuration.',
        seoFocus: true,
    },
    news: {
        name: 'News Management',
        description: 'Editorial content management with structured SEO metadata controls.',
        seoFocus: true,
    },
    images: {
        name: 'Image Management',
        description: 'Media and gallery asset management module.',
        seoFocus: false,
    },
    bookings: {
        name: 'Booking Management',
        description: 'Appointment lifecycle and schedule management module.',
        seoFocus: false,
    },
    'client-messages': {
        name: 'Client Messages',
        description: 'Client contact submissions inbox with moderation and export controls.',
        seoFocus: false,
    },
    services: {
        name: 'Service Management',
        description: 'Service definitions and catalog configuration module.',
        seoFocus: false,
    },
    prices: {
        name: 'Pricing Management',
        description: 'Pricing and offer configuration module.',
        seoFocus: false,
    },
    procedures: {
        name: 'Procedures Management',
        description: 'Medical procedures and SEO metadata implementation module.',
        seoFocus: true,
    },
    patients: {
        name: 'Patients Management',
        description: 'Patient records and care workflow module.',
        seoFocus: false,
    },
    'patient-content': {
        name: 'Patient Content',
        description: 'Patient-focused content management with localized SEO variants.',
        seoFocus: true,
    },
    'local-seo': {
        name: 'Local SEO',
        description: 'Local SEO implementation settings, schema markup and QA dashboard.',
        seoFocus: true,
    },
    'medieval-travel': {
        name: 'Medieval Travel',
        description:
            'Medieval travel orchestration entities, dashboards, and immutable audit trail.',
        seoFocus: false,
    },
    'gallery-sections': {
        name: 'Gallery Sections',
        description: 'Gallery section structure and ordering management module.',
        seoFocus: false,
    },
    'admin-users': {
        name: 'Admin Users',
        description: 'Administrative user account management with elevated MFA enforcement.',
        seoFocus: false,
    },
    chatbot: {
        name: 'Chatbot Management',
        description: 'Conversational assistant configuration and operations module.',
        seoFocus: false,
    },
    'agent-platform': {
        name: 'Agent Platform',
        description: 'Multi-agent orchestration control, execution history, and connector status.',
        seoFocus: false,
    },
    testimonials: {
        name: 'Testimonials Management',
        description: 'Testimonials moderation and publication module.',
        seoFocus: false,
    },
    settings: {
        name: 'Account Settings',
        description: 'Security and account settings module.',
        seoFocus: false,
    },
};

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
    websiteVisits: {
        total: number;
        today: number;
    };
}

function LazyTabFallback() {
    return (
        <div
            className="flex flex-col items-center justify-center py-12"
            role="status"
            aria-live="polite"
        >
            <div className="animate-spin rounded-full h-8 w-8 border-2 border-[#E2E6EA] border-t-[#1D5394]" />
            <p className="mt-3 text-sm text-[#5A6A7E]">Loading section...</p>
        </div>
    );
}

export default function AdminDashboard() {
    const { t, i18n } = useTranslation();
    const router = useRouter();
    const pathname = usePathname();
    const currentLocale = (i18n.resolvedLanguage || i18n.language || 'pl').split('-')[0] as
        | 'pl'
        | 'en'
        | 'de';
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
        websiteVisits: { total: 0, today: 0 },
    });
    const [loading, setLoading] = useState(true);
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [clientMessagesUnreadCount, setClientMessagesUnreadCount] = useState(0);
    const [revenueReport, setRevenueReport] = useState<{
        dailyRevenue: { date: string; bookings: number; revenue: number }[];
        categoryRevenue: { category: string; bookings: number; revenue: number }[];
        staffRevenue: { staff_name: string; bookings: number; revenue: number }[];
    } | null>(null);
    const [isRevenueLoading, setIsRevenueLoading] = useState(false);
    const [hasLoadedRevenue, setHasLoadedRevenue] = useState(false);

    useEffect(() => {
        loadDashboard();

        const timeoutId = setTimeout(() => {
            setLoading(false);
        }, 10000);

        return () => clearTimeout(timeoutId);
    }, []);

    useEffect(() => {
        const prefetchTabs = () => {
            void import('./WebAnalyticsDashboard');
            void import('./PatientsManager');
            void import('./LocalSeoManager');
            void import('./NewsManager');
        };

        if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
            const callback = window.requestIdleCallback(() => {
                prefetchTabs();
            });
            return () => {
                if (typeof window.cancelIdleCallback === 'function') {
                    window.cancelIdleCallback(callback);
                }
            };
        }

        const timeoutId = window.setTimeout(prefetchTabs, 1500);
        return () => window.clearTimeout(timeoutId);
    }, []);

    useEffect(() => {
        const handleHashChange = () => {
            const tabFromHash = parseTabFromHash(window.location.hash);
            if (tabFromHash) {
                setActiveTab(tabFromHash);
                return;
            }

            if (window.location.hash) {
                window.history.replaceState(
                    null,
                    '',
                    `${window.location.pathname}${window.location.search}`
                );
            }
        };

        handleHashChange();
        window.addEventListener('hashchange', handleHashChange);
        return () => window.removeEventListener('hashchange', handleHashChange);
    }, []);

    useEffect(() => {
        if (typeof window === 'undefined') {
            return;
        }

        const expectedHash = activeTab === 'dashboard' ? '' : `#${activeTab}`;
        const nextUrl = `${window.location.pathname}${window.location.search}${expectedHash}`;
        const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;

        if (nextUrl !== currentUrl) {
            window.history.replaceState(null, '', nextUrl);
        }
    }, [activeTab]);

    useEffect(() => {
        if (!user || hasLoadedRevenue || isRevenueLoading || activeTab !== 'dashboard') {
            return;
        }

        void loadRevenueReport();
    }, [activeTab, hasLoadedRevenue, isRevenueLoading, user]);

    useEffect(() => {
        if (!user) {
            return;
        }

        void loadClientMessagesUnreadCount();
        const intervalId = window.setInterval(() => {
            void loadClientMessagesUnreadCount();
        }, 60_000);

        return () => window.clearInterval(intervalId);
    }, [user]);

    const isSeoCriticalTab = REQUIRED_SCHEMA_TABS.has(activeTab);

    const loadDashboard = async () => {
        try {
            const userResponse = await adminApi.getCurrentUser();
            if (userResponse.data) {
                setUser(userResponse.data);
            } else {
                window.location.href = `/${currentLocale}/admin/login`;
                return;
            }

            const dashboardStats = await adminApi.getDashboardStats({
                fields: [
                    'bookings',
                    'revenue',
                    'counts',
                    'patientBookings',
                    'recentBookings',
                    'upcomingToday',
                    'bookingsByCategory',
                    'websiteVisits',
                ],
                recentLimit: 5,
                upcomingLimit: 20,
                categoriesLimit: 10,
            });
            if (dashboardStats.data) {
                setStats(dashboardStats.data);
            }

            await loadClientMessagesUnreadCount();
        } catch (error) {
            logger.error('Failed to load dashboard:', { error: error });
            // Fallback to default stats instead of redirecting
            setStats({
                bookings: { total: 0, pending: 0, confirmed: 0, completed: 0, today: 0 },
                revenue: { total: 0, last30Days: 0, last7Days: 0 },
                counts: { staff: 0, news: 0, services: 0, procedures: 0, patients: 0 },
                patientBookings: { total: 0, pending: 0, confirmed: 0 },
                recentBookings: [],
                upcomingToday: [],
                bookingsByCategory: [],
                websiteVisits: { total: 0, today: 0 },
            });

            // Provide specific error message based on error type
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            if (errorMessage.includes('401') || errorMessage.includes('Unauthorized')) {
                alert('Session expired. Please log in again.');
                adminApi.clearToken();
                window.location.href = `/${currentLocale}/admin/login`;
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

    const loadClientMessagesUnreadCount = async () => {
        if (user?.role !== 'admin' && user?.role !== 'superadmin') {
            setClientMessagesUnreadCount(0);
            return;
        }

        try {
            const response = await adminApi.getClientMessagesUnreadCount();
            setClientMessagesUnreadCount(response.data?.count ?? 0);
        } catch {
            // Ignore auxiliary unread count failures to keep dashboard usable.
        }
    };

    const loadRevenueReport = async () => {
        try {
            setIsRevenueLoading(true);
            const revenueResponse = await adminApi.getRevenueReport('30days', {
                fields: ['dailyRevenue', 'categoryRevenue', 'staffRevenue'],
                dailyLimit: 120,
                categoryLimit: 10,
                staffLimit: 10,
            });
            if (revenueResponse.data) {
                setRevenueReport(revenueResponse.data);
            }
        } catch {
            // Revenue report is optional and should not block dashboard usage.
        } finally {
            setHasLoadedRevenue(true);
            setIsRevenueLoading(false);
        }
    };

    const handleLogout = useCallback(async () => {
        try {
            await adminApi.logout();
        } catch {
            adminApi.clearToken();
        }

        // Clear the session auth cache so the next login performs a full auth check
        if (typeof window !== 'undefined') {
            sessionStorage.removeItem('amc_sc_auth:verified');
            try {
                window.localStorage.setItem(
                    'amc_admin_session_sync_event',
                    JSON.stringify({
                        type: 'logout',
                        reason: 'manual',
                        source: 'admin-dashboard',
                        ts: Date.now(),
                    })
                );
            } catch {
                // no-op
            }
        }
        window.location.href = `/${currentLocale}/admin/login`;
    }, [currentLocale]);

    const buildLocalizedPath = (nextLocale: 'en' | 'pl') => {
        const routePath = pathname || '/';
        const pathWithoutLocale = routePath.replace(/^\/(pl|en|de)(?=\/|$)/, '');
        const normalizedPath = pathWithoutLocale === '' ? '' : pathWithoutLocale;
        const hash =
            typeof window !== 'undefined' && parseTabFromHash(window.location.hash)
                ? window.location.hash
                : '';
        return `/${nextLocale}${normalizedPath}${hash}`;
    };

    const handleLanguageSwitch = async (nextLocale: 'en' | 'pl') => {
        if (nextLocale === currentLocale) {
            return;
        }

        await i18n.changeLanguage(nextLocale);
        router.replace(buildLocalizedPath(nextLocale), { scroll: false });
    };

    const navItems = [
        { id: 'dashboard' as TabType, label: t('admin.nav.dashboard'), icon: LayoutDashboard },
        {
            id: 'analytics' as TabType,
            label: t('admin.nav.analytics', { defaultValue: 'Analytics' }),
            icon: BarChart3,
        },
        { id: 'bookings' as TabType, label: t('admin.nav.bookings'), icon: Calendar },
        {
            id: 'client-messages' as TabType,
            label: t('admin.nav.clientMessages', { defaultValue: 'Wiadomości klientów' }),
            icon: Mail,
        },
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
        {
            id: 'admin-users' as TabType,
            label: t('admin.nav.adminUsers', { defaultValue: 'Użytkownicy admin' }),
            icon: Shield,
        },
        { id: 'chatbot' as TabType, label: t('admin.nav.chatbot'), icon: Bot },
        {
            id: 'agent-platform' as TabType,
            label: t('admin.nav.agentPlatform', { defaultValue: 'Agent Platform' }),
            icon: Bot,
        },
        { id: 'testimonials' as TabType, label: t('admin.nav.testimonials'), icon: Star },
        {
            id: 'patient-content' as TabType,
            label: t('admin.nav.patientContent', { defaultValue: 'Treści pacjentów' }),
            icon: FileText,
        },
        {
            id: 'local-seo' as TabType,
            label: t('admin.nav.localSeo', { defaultValue: 'Local SEO' }),
            icon: Globe,
        },
        {
            id: 'medieval-travel' as TabType,
            label: t('admin.nav.medievalTravel', { defaultValue: 'Medieval Travel' }),
            icon: ScrollText,
        },
        { id: 'settings' as TabType, label: t('admin.nav.account'), icon: Lock },
    ];

    const handleNavClick = (tabId: TabType) => {
        setActiveTab(tabId);
        setSidebarOpen(false);
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-[#F4F6F8]">
                <div className="flex flex-col items-center gap-4">
                    <div className="animate-spin rounded-full h-10 w-10 border-2 border-[#E2E6EA] border-t-[#1D5394]"></div>
                    <p className="text-sm text-[#8FA0B4] tracking-wide uppercase font-medium">
                        Loading
                    </p>
                </div>
            </div>
        );
    }

    if (!user) {
        window.location.href = `/${currentLocale}/admin/login`;
        return null;
    }

    return (
        <AdminLayout>
            <div
                className="min-h-screen bg-[#F4F6F8] flex"
                data-active-tab-name={TAB_SEO_CONFIG[activeTab].name}
                data-seo-critical-tab={isSeoCriticalTab ? 'true' : 'false'}
            >
                {/* Mobile Header */}
                <div className="lg:hidden fixed top-0 left-0 right-0 z-40 h-16 bg-white border-b border-[#E2E6EA] px-4 py-3 flex items-center justify-between">
                    <button
                        onClick={() => setSidebarOpen(true)}
                        className="p-2 rounded-lg hover:bg-[#F0F4F8] text-[#6B7C93]"
                        aria-label={t('admin.common.openMenu')}
                    >
                        <Menu size={22} />
                    </button>
                    <NextImage
                        src={logo}
                        alt="AMC"
                        className="h-6 w-auto"
                        width={120}
                        height={24}
                    />
                    <div className="w-10" />
                </div>

                {/* Mobile Overlay */}
                {sidebarOpen && (
                    <div
                        className="lg:hidden fixed inset-0 z-40 bg-[#1A2332]/40"
                        onClick={() => setSidebarOpen(false)}
                    />
                )}

                {/* Sidebar */}
                <aside
                    className={`fixed top-16 bottom-0 lg:top-0 left-0 z-50 w-64 bg-white border-r border-[#E2E6EA] flex flex-col transform transition-transform duration-300 ease-in-out ${
                        sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
                    }`}
                >
                    {/* Sidebar Header — shown on desktop */}
                    <div className="hidden lg:flex items-center gap-2.5 px-5 py-5 border-b border-[#E2E6EA]">
                        <NextImage
                            src={logo}
                            alt="AMC"
                            className="h-9 w-auto flex-shrink-0"
                            width={180}
                            height={36}
                        />
                        <div>
                            <p className="text-xs font-semibold text-[#1A2332] tracking-widest uppercase leading-none">
                                AMC
                            </p>
                            <p className="text-[10px] text-[#8FA0B4] tracking-wide leading-tight mt-0.5">
                                Admin Panel
                            </p>
                        </div>
                    </div>

                    {/* Mobile Close Button */}
                    <div className="lg:hidden flex items-center justify-between p-4 border-b border-[#E2E6EA]">
                        <span className="font-semibold text-[#1A2332]">
                            {t('admin.common.menu')}
                        </span>
                        <button
                            onClick={() => setSidebarOpen(false)}
                            className="p-2 rounded-lg hover:bg-[#F0F4F8] text-[#6B7C93]"
                            aria-label={t('admin.common.closeMenu')}
                        >
                            <X size={18} />
                        </button>
                    </div>

                    <nav className="flex-1 p-3 space-y-0.5 pt-3 lg:pt-4 overflow-y-auto">
                        {navItems.map((item) => (
                            <button
                                key={item.id}
                                onClick={() => handleNavClick(item.id)}
                                className={`w-full flex items-center gap-3 px-8 py-4 rounded-full bg-transparent text-sm font-medium text-foreground shadow-lg border border-primary/20 group transition-all duration-300 overflow-hidden ${
                                    activeTab === item.id
                                        ? 'bg-primary/10 text-primary font-semibold border-primary/40'
                                        : 'hover:border-primary/40 hover:bg-primary/5'
                                }`}
                            >
                                <item.icon size={18} className="flex-shrink-0" />
                                <span className="truncate">{item.label}</span>
                                {item.id === 'client-messages' && clientMessagesUnreadCount > 0 && (
                                    <span className="ml-auto inline-flex min-w-6 justify-center rounded-full bg-[#1D5394] px-2 py-0.5 text-[11px] font-semibold text-white">
                                        {clientMessagesUnreadCount > 99
                                            ? '99+'
                                            : clientMessagesUnreadCount}
                                    </span>
                                )}
                            </button>
                        ))}
                    </nav>

                    <div className="p-4 border-t border-[#E2E6EA]">
                        {user && (
                            <div className="space-y-2">
                                <div
                                    className="inline-flex items-center gap-1 p-1 rounded-full bg-[#F0F4F8] border border-[#DDE2E8]"
                                    role="group"
                                    aria-label={t('language.switcherLabel', {
                                        language: currentLocale === 'en' ? 'English' : 'Polski',
                                    })}
                                >
                                    {(
                                        [
                                            {
                                                code: 'en' as const,
                                                label: 'ENG',
                                                languageName: 'English',
                                            },
                                            {
                                                code: 'pl' as const,
                                                label: 'PL',
                                                languageName: 'Polski',
                                            },
                                        ] as const
                                    ).map((langOption) => {
                                        const isActive = currentLocale === langOption.code;
                                        return (
                                            <button
                                                key={langOption.code}
                                                onClick={() => {
                                                    void handleLanguageSwitch(langOption.code);
                                                }}
                                                className={`px-3 py-1.5 text-xs font-semibold rounded-full transition-colors ${
                                                    isActive
                                                        ? 'bg-white text-[#1D5394] shadow-sm'
                                                        : 'text-[#5A6A7E] hover:text-[#1A2332]'
                                                }`}
                                                aria-label={t('language.switcherLabel', {
                                                    language: langOption.languageName,
                                                })}
                                                aria-pressed={isActive}
                                            >
                                                {langOption.label}
                                            </button>
                                        );
                                    })}
                                </div>
                                <div className="flex items-center gap-2.5">
                                    <div className="w-8 h-8 rounded-full bg-[#EAF1FB] flex items-center justify-center flex-shrink-0">
                                        <span className="text-xs font-semibold text-[#1D5394]">
                                            {(user.name || user.email).charAt(0).toUpperCase()}
                                        </span>
                                    </div>
                                    <span className="text-sm text-[#1A2332] font-medium truncate max-w-[140px]">
                                        {user.name || user.email}
                                    </span>
                                </div>
                                <button
                                    onClick={handleLogout}
                                    className="w-full px-3 py-2 text-sm text-[#5A6A7E] border border-[#DDE2E8] rounded-lg hover:bg-[#F0F4F8] hover:text-[#1A2332] transition-colors text-left"
                                >
                                    {t('admin.common.logout')}
                                </button>
                            </div>
                        )}
                    </div>
                </aside>

                {/* Main Content */}
                <main className="w-full lg:ml-64 lg:w-[calc(100%-16rem)] min-w-0 px-4 pt-2 pb-8 lg:px-8 lg:pt-4 lg:pb-16 overflow-auto mt-16 lg:mt-0">
                    <Suspense fallback={<LazyTabFallback />}>
                        {activeTab === 'dashboard' && (
                            <Dashboard stats={stats} revenueReport={revenueReport} />
                        )}
                        {activeTab === 'analytics' && <WebAnalyticsDashboard />}
                        {activeTab === 'staff' && <StaffManager />}
                        {activeTab === 'news' && <NewsManager />}
                        {activeTab === 'images' && <ImageManager />}
                        {activeTab === 'bookings' && <BookingManager />}
                        {activeTab === 'client-messages' && (
                            <ClientMessagesManager
                                onUnreadCountChange={setClientMessagesUnreadCount}
                            />
                        )}
                        {activeTab === 'services' && <ServiceManager />}
                        {activeTab === 'prices' && <PriceManager userRole={user?.role ?? null} />}
                        {activeTab === 'procedures' && <ProceduresManager />}
                        {activeTab === 'patients' && <PatientsManager />}
                        {activeTab === 'gallery-sections' && <GallerySectionsManager />}
                        {activeTab === 'admin-users' && <AdminUsersManager />}
                        {activeTab === 'chatbot' && <ChatbotManager />}
                        {activeTab === 'agent-platform' && <AgentPlatformManager />}
                        {activeTab === 'testimonials' && <TestimonialsManager />}
                        {activeTab === 'patient-content' && <PatientContentManager />}
                        {activeTab === 'local-seo' && (
                            <LocalSeoManager userRole={user?.role ?? null} />
                        )}
                        {activeTab === 'medieval-travel' && <MedievalTravelAdminClient />}
                        {activeTab === 'settings' && <AccountSettings />}
                    </Suspense>
                </main>
            </div>
        </AdminLayout>
    );
}
