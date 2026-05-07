'use client';

import { logger } from '@/lib/client-logger';
import { useState, useEffect, lazy, Suspense, useCallback, useMemo, useRef } from 'react';
import NextImage from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { adminApi } from '../../services/adminApi';
import { useTranslation } from 'react-i18next';
import { useAdminAccess } from '@/features/auth/components';
import {
    LayoutDashboard,
    Users,
    Newspaper,
    Image,
    DollarSign,
    Stethoscope,
    Lock,
    Menu,
    X,
    Bot,
    Star,
    FileText,
    Globe,
    Shield,
    Mail,
    FileSearch,
} from 'lucide-react';

const logo = '/Napis.svg';

// Shell always loaded
import AdminLayout from '../../components/AdminLayout';
import { ADMIN_NAV_SECTION_IDS, groupAdminNavItems } from './adminNavigationAccess';

// Group related admin tabs into a few async bundles to avoid one chunk per tab.
const Dashboard = lazy(() =>
    import('./bundles/AdminCoreBundle').then((module) => ({ default: module.Dashboard }))
);
const ClientMessagesManager = lazy(() =>
    import('./bundles/AdminCoreBundle').then((module) => ({
        default: module.ClientMessagesManager,
    }))
);
const AccountSettings = lazy(() =>
    import('./bundles/AdminCoreBundle').then((module) => ({ default: module.AccountSettings }))
);
const AdminUsersManager = lazy(() =>
    import('./bundles/AdminCoreBundle').then((module) => ({ default: module.AdminUsersManager }))
);

// Each business manager in its own async chunk — prevents co-loading StaffManager +
// PriceManager when only the Procedures tab is opened, and vice-versa.
const StaffManager = lazy(() => import('./StaffManager'));
const ProceduresManager = lazy(() => import('./ProceduresManager'));
const PriceManager = lazy(() => import('./PriceManagerUnified'));

const NewsManager = lazy(() =>
    import('./bundles/AdminContentBundle').then((module) => ({ default: module.NewsManager }))
);
const ImageManager = lazy(() =>
    import('./bundles/AdminContentBundle').then((module) => ({ default: module.ImageManager }))
);
const GallerySectionsManager = lazy(() =>
    import('./bundles/AdminContentBundle').then((module) => ({
        default: module.GallerySectionsManager,
    }))
);
const TestimonialsManager = lazy(() =>
    import('./bundles/AdminContentBundle').then((module) => ({
        default: module.TestimonialsManager,
    }))
);
const PartnersManager = lazy(() =>
    import('./bundles/AdminContentBundle').then((module) => ({
        default: module.PartnersManager,
    }))
);
const PatientContentManager = lazy(() =>
    import('./bundles/AdminContentBundle').then((module) => ({
        default: module.PatientContentManager,
    }))
);

const LocalSeoManager = lazy(() =>
    import('./bundles/AdminAdvancedBundle').then((module) => ({ default: module.LocalSeoManager }))
);
const SeoCommandCenter = lazy(() =>
    import('./bundles/AdminAdvancedBundle').then((module) => ({
        default: module.SeoCommandCenter,
    }))
);
const VirtualSeoExplorer = lazy(() =>
    import('./bundles/AdminAdvancedBundle').then((module) => ({
        default: module.VirtualSeoExplorer,
    }))
);
const ChatbotManager = lazy(() =>
    import('./bundles/AdminAdvancedBundle').then((module) => ({ default: module.ChatbotManager }))
);
const AgentPlatformManager = lazy(() =>
    import('./bundles/AdminAdvancedBundle').then((module) => ({
        default: module.AgentPlatformManager,
    }))
);
const UrlTranslationsManager = lazy(() =>
    import('./bundles/AdminAdvancedBundle').then((module) => ({
        default: module.UrlTranslationsManager,
    }))
);

type TabType =
    | 'dashboard'
    | 'staff'
    | 'news'
    | 'images'
    | 'client-messages'
    | 'prices'
    | 'procedures'
    | 'patient-content'
    | 'local-seo'
    | 'seo-command-center'
    | 'virtual-seo-explorer'
    | 'gallery-sections'
    | 'partners'
    | 'admin-users'
    | 'chatbot'
    | 'agent-platform'
    | 'testimonials'
    | 'url-translations'
    | 'settings';

type NavSectionId =
    | 'admin-core'
    | 'content-management'
    | 'business-operations'
    | 'communication'
    | 'advanced-tools'
    | 'user-management';

const VALID_TABS: readonly TabType[] = [
    'dashboard',
    'staff',
    'news',
    'images',
    'client-messages',
    'prices',
    'procedures',
    'patient-content',
    'local-seo',
    'seo-command-center',
    'virtual-seo-explorer',
    'gallery-sections',
    'partners',
    'admin-users',
    'chatbot',
    'agent-platform',
    'testimonials',
    'url-translations',
    'settings',
];

const REQUIRED_SCHEMA_TABS: ReadonlySet<TabType> = new Set([
    'local-seo',
    'procedures',
    'staff',
    'news',
]);
const ADMIN_LOCALE_SCROLL_KEY = 'amc:admin:locale-switch-scroll';

function parseTabFromHash(hashValue: string): TabType | null {
    const normalized = hashValue.replace(/^#/, '');
    if (!normalized) {
        return null;
    }

    // Support sub-hashes like `#seo-command-center/pages/home` — the base
    // segment determines the active tab, the rest is consumed by the panel.
    const baseSegment = normalized.split('/')[0] ?? normalized;

    if ((VALID_TABS as readonly string[]).includes(normalized)) {
        return normalized as TabType;
    }
    if ((VALID_TABS as readonly string[]).includes(baseSegment)) {
        return baseSegment as TabType;
    }
    return null;
}

const TAB_SEO_CONFIG: Record<TabType, { name: string; description: string; seoFocus: boolean }> = {
    dashboard: {
        name: 'Dashboard Overview',
        description: 'Operational overview with booking and performance summaries.',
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
    'client-messages': {
        name: 'Client Messages',
        description: 'Client contact submissions inbox with moderation and export controls.',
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
    'seo-command-center': {
        name: 'SEO Command Center',
        description:
            'Superadmin single-source-of-truth for global SEO defaults, per-page overrides, robots.txt, sitemap summary and cross-entity SEO audits.',
        seoFocus: true,
    },
    'virtual-seo-explorer': {
        name: 'Virtual SEO Explorer',
        description:
            'Enterprise-grade observability for virtual local SEO pages. Search, debug, and analyze generated pages.',
        seoFocus: true,
    },
    'gallery-sections': {
        name: 'Gallery Sections',
        description: 'Gallery section structure and ordering management module.',
        seoFocus: false,
    },
    partners: {
        name: 'Partners Management',
        description: 'Homepage partner logo management with image uploads and ordering.',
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
    'url-translations': {
        name: 'URL Translations',
        description: 'Multilingual slug management for all content entities.',
        seoFocus: true,
    },
    settings: {
        name: 'Account Settings',
        description: 'Security and account settings module.',
        seoFocus: false,
    },
};

interface DashboardStats {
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
    const { user: accessUser } = useAdminAccess();
    const router = useRouter();
    const pathname = usePathname();
    const mainContentRef = useRef<HTMLElement | null>(null);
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
        revenue: { total: 0, last30Days: 0, last7Days: 0 },
        counts: { staff: 0, news: 0, services: 0, procedures: 0, patients: 0 },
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
            void import('./bundles/AdminAdvancedBundle');
            void import('./bundles/AdminContentBundle');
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
        if (typeof window === 'undefined') {
            return;
        }

        const persistedScroll = sessionStorage.getItem(ADMIN_LOCALE_SCROLL_KEY);
        if (!persistedScroll) {
            return;
        }

        sessionStorage.removeItem(ADMIN_LOCALE_SCROLL_KEY);

        try {
            const parsed = JSON.parse(persistedScroll) as {
                mainScrollTop?: number;
                viewportScrollY?: number;
            };

            requestAnimationFrame(() => {
                if (typeof parsed.viewportScrollY === 'number') {
                    window.scrollTo({ top: parsed.viewportScrollY, behavior: 'auto' });
                }

                if (
                    typeof parsed.mainScrollTop === 'number' &&
                    mainContentRef.current instanceof HTMLElement
                ) {
                    mainContentRef.current.scrollTop = parsed.mainScrollTop;
                }
            });
        } catch {
            // no-op
        }
    }, [pathname]);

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
                fields: ['revenue', 'counts', 'websiteVisits'],
            });
            if (dashboardStats.data) {
                setStats(dashboardStats.data);
            }

            await loadClientMessagesUnreadCount();
        } catch (error) {
            logger.error('Failed to load dashboard:', { error: error });
            // Fallback to default stats instead of redirecting
            setStats({
                revenue: { total: 0, last30Days: 0, last7Days: 0 },
                counts: { staff: 0, news: 0, services: 0, procedures: 0, patients: 0 },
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

        if (typeof window !== 'undefined') {
            sessionStorage.setItem(
                ADMIN_LOCALE_SCROLL_KEY,
                JSON.stringify({
                    mainScrollTop: mainContentRef.current?.scrollTop ?? 0,
                    viewportScrollY: window.scrollY,
                })
            );
        }

        await i18n.changeLanguage(nextLocale);
        router.replace(buildLocalizedPath(nextLocale), { scroll: false });
    };

    const sectionLabels: Record<NavSectionId, string> = {
        'admin-core': t('admin.nav.section.adminCore', { defaultValue: 'Admin Core' }),
        'content-management': t('admin.nav.section.contentManagement', {
            defaultValue: 'Content Management',
        }),
        'business-operations': t('admin.nav.section.businessOperations', {
            defaultValue: 'Business / Operations',
        }),
        communication: t('admin.nav.section.communication', {
            defaultValue: 'Communication',
        }),
        'advanced-tools': t('admin.nav.section.advancedTools', {
            defaultValue: 'Advanced Tools',
        }),
        'user-management': t('admin.nav.section.userManagement', {
            defaultValue: 'User Management',
        }),
    };

    const allItems = [
        {
            id: 'dashboard' as TabType,
            label: t('admin.nav.dashboard'),
            icon: LayoutDashboard,
            section: ADMIN_NAV_SECTION_IDS.ADMIN_CORE,
        },
        {
            id: 'client-messages' as TabType,
            label: t('admin.nav.clientMessages', { defaultValue: 'Wiadomości klientów' }),
            icon: Mail,
            section: ADMIN_NAV_SECTION_IDS.COMMUNICATION,
        },
        {
            id: 'staff' as TabType,
            label: t('admin.nav.staff'),
            icon: Users,
            section: ADMIN_NAV_SECTION_IDS.BUSINESS_OPERATIONS,
        },
        {
            id: 'procedures' as TabType,
            label: t('admin.nav.procedures'),
            icon: Stethoscope,
            section: ADMIN_NAV_SECTION_IDS.BUSINESS_OPERATIONS,
        },
        {
            id: 'prices' as TabType,
            label: t('admin.nav.prices'),
            icon: DollarSign,
            section: ADMIN_NAV_SECTION_IDS.BUSINESS_OPERATIONS,
        },
        {
            id: 'news' as TabType,
            label: t('admin.nav.news'),
            icon: Newspaper,
            section: ADMIN_NAV_SECTION_IDS.CONTENT_MANAGEMENT,
        },
        {
            id: 'images' as TabType,
            label: t('admin.nav.gallery'),
            icon: Image,
            section: ADMIN_NAV_SECTION_IDS.CONTENT_MANAGEMENT,
        },
        {
            id: 'gallery-sections' as TabType,
            label: t('admin.nav.gallerySections'),
            icon: Image,
            section: ADMIN_NAV_SECTION_IDS.CONTENT_MANAGEMENT,
        },
        {
            id: 'partners' as TabType,
            label: t('admin.nav.partners', { defaultValue: 'Partners' }),
            icon: Globe,
            section: ADMIN_NAV_SECTION_IDS.CONTENT_MANAGEMENT,
        },
        {
            id: 'admin-users' as TabType,
            label: t('admin.nav.adminUsers', { defaultValue: 'Użytkownicy admin' }),
            icon: Shield,
            section: ADMIN_NAV_SECTION_IDS.USER_MANAGEMENT,
        },
        {
            id: 'chatbot' as TabType,
            label: t('admin.nav.chatbot'),
            icon: Bot,
            section: ADMIN_NAV_SECTION_IDS.ADVANCED_TOOLS,
        },
        {
            id: 'agent-platform' as TabType,
            label: t('admin.nav.agentPlatform', { defaultValue: 'Agent Platform' }),
            icon: Bot,
            section: ADMIN_NAV_SECTION_IDS.ADVANCED_TOOLS,
        },
        {
            id: 'testimonials' as TabType,
            label: t('admin.nav.testimonials'),
            icon: Star,
            section: ADMIN_NAV_SECTION_IDS.CONTENT_MANAGEMENT,
        },
        {
            id: 'patient-content' as TabType,
            label: t('admin.nav.patientContent', { defaultValue: 'Treści pacjentów' }),
            icon: FileText,
            section: ADMIN_NAV_SECTION_IDS.CONTENT_MANAGEMENT,
        },
        {
            id: 'local-seo' as TabType,
            label: t('admin.nav.localSeo', { defaultValue: 'Local SEO' }),
            icon: Globe,
            section: ADMIN_NAV_SECTION_IDS.ADVANCED_TOOLS,
        },
        {
            id: 'seo-command-center' as TabType,
            label: t('admin.nav.seoCommandCenter', { defaultValue: 'SEO Command Center' }),
            icon: Globe,
            section: ADMIN_NAV_SECTION_IDS.ADVANCED_TOOLS,
        },
        {
            id: 'virtual-seo-explorer' as TabType,
            label: t('admin.nav.virtualSeoExplorer', { defaultValue: 'Virtual SEO Explorer' }),
            icon: FileSearch,
            section: ADMIN_NAV_SECTION_IDS.ADVANCED_TOOLS,
        },
        {
            id: 'url-translations' as TabType,
            label: t('admin.nav.urlTranslations', { defaultValue: 'URL Translations' }),
            icon: Globe,
            section: ADMIN_NAV_SECTION_IDS.ADVANCED_TOOLS,
        },
        {
            id: 'settings' as TabType,
            label: t('admin.nav.account'),
            icon: Lock,
            section: ADMIN_NAV_SECTION_IDS.ADMIN_CORE,
        },
    ];

    const menuSections = useMemo(() => {
        const currentRole = accessUser?.role ?? user?.role ?? null;
        return groupAdminNavItems(currentRole, allItems);
    }, [accessUser?.role, allItems, user?.role]);

    const menuItems = useMemo(
        () => menuSections.flatMap((section) => section.items),
        [menuSections]
    );

    useEffect(() => {
        if (menuItems.length === 0) {
            return;
        }

        const hasActiveTabAccess = menuItems.some((item) => item.id === activeTab);
        if (!hasActiveTabAccess) {
            setActiveTab(menuItems[0].id);
        }
    }, [activeTab, menuItems]);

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

                    <nav className="flex-1 overflow-y-auto px-3 pb-3 pt-3 lg:pt-4">
                        <div className="space-y-5">
                            {menuSections.map((section) => (
                                <div key={section.id} className="space-y-2">
                                    <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#8FA0B4]">
                                        {sectionLabels[section.id]}
                                    </p>
                                    <div className="space-y-0.5">
                                        {section.items.map((item) => (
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
                                                {item.id === 'client-messages' &&
                                                    clientMessagesUnreadCount > 0 && (
                                                        <span className="ml-auto inline-flex min-w-6 justify-center rounded-full bg-[#1D5394] px-2 py-0.5 text-[11px] font-semibold text-white">
                                                            {clientMessagesUnreadCount > 99
                                                                ? '99+'
                                                                : clientMessagesUnreadCount}
                                                        </span>
                                                    )}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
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
                <main
                    ref={mainContentRef}
                    className="w-full lg:ml-64 lg:w-[calc(100%-16rem)] min-w-0 px-4 pt-2 pb-8 lg:px-8 lg:pt-4 lg:pb-16 overflow-auto mt-16 lg:mt-0"
                >
                    <Suspense fallback={<LazyTabFallback />}>
                        {activeTab === 'dashboard' && (
                            <Dashboard stats={stats} revenueReport={revenueReport} />
                        )}
                        {activeTab === 'staff' && <StaffManager />}
                        {activeTab === 'news' && <NewsManager />}
                        {activeTab === 'images' && <ImageManager />}
                        {activeTab === 'client-messages' && (
                            <ClientMessagesManager
                                onUnreadCountChange={setClientMessagesUnreadCount}
                            />
                        )}
                        {activeTab === 'prices' && <PriceManager userRole={user?.role ?? null} />}
                        {activeTab === 'procedures' && <ProceduresManager />}
                        {activeTab === 'gallery-sections' && <GallerySectionsManager />}
                        {activeTab === 'partners' && <PartnersManager />}
                        {activeTab === 'admin-users' && <AdminUsersManager />}
                        {activeTab === 'chatbot' && <ChatbotManager />}
                        {activeTab === 'agent-platform' && <AgentPlatformManager />}
                        {activeTab === 'testimonials' && <TestimonialsManager />}
                        {activeTab === 'patient-content' && <PatientContentManager />}
                        {activeTab === 'local-seo' && (
                            <LocalSeoManager userRole={user?.role ?? null} />
                        )}
                        {activeTab === 'seo-command-center' && (
                            <SeoCommandCenter userRole={user?.role ?? null} />
                        )}
                        {activeTab === 'virtual-seo-explorer' && <VirtualSeoExplorer />}
                        {activeTab === 'url-translations' && <UrlTranslationsManager />}
                        {activeTab === 'settings' && <AccountSettings />}
                    </Suspense>
                </main>
            </div>
        </AdminLayout>
    );
}
