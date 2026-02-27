import { useRouter } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import {
    Calendar,
    ArrowRight,
    DollarSign,
    Stethoscope,
    UserCheck,
    TrendingUp,
    BarChart3,
    Eye,
} from 'lucide-react';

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

interface RevenueReport {
    dailyRevenue: { date: string; bookings: number; revenue: number }[];
    categoryRevenue: { category: string; bookings: number; revenue: number }[];
    staffRevenue: { staff_name: string; bookings: number; revenue: number }[];
}

interface DashboardProps {
    stats: DashboardStats;
    revenueReport?: RevenueReport | null;
}

export default function Dashboard({ stats, revenueReport }: DashboardProps) {
    const router = useRouter();
    const { t } = useTranslation();

    const getBookingStatusLabel = (status: string) => {
        switch (status) {
            case 'confirmed':
                return t('admin.status.confirmedShort');
            case 'pending':
                return t('admin.status.pendingShort');
            default:
                return status;
        }
    };

    const statCards = [
        {
            id: 'bookings',
            title: t('admin.nav.bookings'),
            value: stats.bookings.total,
            subtitle: t('admin.dashboard.pendingCount', { count: stats.bookings.pending }),
            color: 'purple',
            icon: Calendar,
            route: '/admin#bookings',
        },
        {
            id: 'patients',
            title: t('admin.nav.patients'),
            value: stats.counts.patients,
            subtitle: t('admin.dashboard.registered'),
            color: 'blue',
            icon: UserCheck,
            route: '/admin#patients',
        },
        {
            id: 'procedures',
            title: t('admin.nav.procedures'),
            value: stats.counts.procedures,
            subtitle: t('admin.dashboard.active'),
            color: 'green',
            icon: Stethoscope,
            route: '/admin#procedures',
        },
        {
            id: 'websiteVisits',
            title: t('admin.dashboard.websiteVisits'),
            value: stats.websiteVisits.total,
            subtitle: t('admin.dashboard.todayCount', { count: stats.websiteVisits.today }),
            color: 'blue',
            icon: Eye,
            route: '/admin',
        },
        {
            id: 'revenue',
            title: t('admin.dashboard.revenue'),
            value: `${(stats.revenue.total / 1000).toFixed(1)}k`,
            subtitle: t('admin.dashboard.last30DaysValue', {
                value: (stats.revenue.last30Days / 1000).toFixed(1),
            }),
            color: 'orange',
            icon: DollarSign,
            route: '/admin#prices',
        },
    ];

    const handleCardClick = (route: string) => {
        const [path, hash] = route.split('#');
        router.push(path);
        if (hash) {
            // Trigger tab change after navigation
            setTimeout(() => {
                window.location.hash = hash;
                window.dispatchEvent(new HashChangeEvent('hashchange'));
            }, 100);
        }
    };

    return (
        <div>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 mb-8">
                <h2 className="text-xl sm:text-2xl font-semibold text-[#1A2332] tracking-tight">
                    {t('admin.dashboard.title')}
                </h2>
                <div className="text-xs sm:text-sm text-[#8FA0B4] font-medium">
                    {t('admin.dashboard.updatedAt')} {new Date().toLocaleTimeString('pl-PL')}
                </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-5 mb-8">
                {statCards.map((card) => (
                    <div
                        key={card.id}
                        onClick={() => handleCardClick(card.route)}
                        className="bg-white border border-[#E8ECF0] rounded-xl shadow-[0_1px_4px_rgba(45,65,90,0.08)] p-4 sm:p-5 hover:shadow-[0_3px_12px_rgba(45,65,90,0.12)] cursor-pointer group"
                    >
                        <div className="flex items-center justify-between mb-3 sm:mb-4">
                            <div
                                className={`w-9 h-9 sm:w-11 sm:h-11 rounded-lg ${getColorClasses(card.color)} flex items-center justify-center`}
                            >
                                <card.icon className="w-4 h-4 sm:w-5 sm:h-5" />
                            </div>
                            <ArrowRight className="w-4 h-4 text-[#8FA0B4] group-hover:text-[#1D5394]" />
                        </div>
                        <div className="space-y-0.5 sm:space-y-1">
                            <h3 className="text-xs sm:text-sm font-medium text-[#5A6A7E] uppercase tracking-wide">
                                {card.title}
                            </h3>
                            <p className="text-xl sm:text-2xl font-bold text-[#1A2332]">
                                {card.value}
                            </p>
                            <p className="text-xs sm:text-sm text-[#8FA0B4] truncate">
                                {card.subtitle}
                            </p>
                        </div>
                    </div>
                ))}
            </div>

            {/* Quick Actions */}
            <div className="bg-white border border-[#E8ECF0] rounded-xl shadow-[0_1px_4px_rgba(45,65,90,0.08)] p-5 sm:p-6">
                <h3 className="text-sm font-semibold text-[#5A6A7E] uppercase tracking-widest mb-5">
                    {t('admin.dashboard.quickActions')}
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
                    <button
                        onClick={() => handleCardClick('/admin#bookings')}
                        className="flex items-center gap-2 sm:gap-3 p-3 sm:p-4 border border-[#DDE2E8] rounded-lg hover:border-[#1D5394] hover:bg-[#EAF1FB] text-left"
                    >
                        <Calendar className="w-4 h-4 sm:w-5 sm:h-5 text-[#1D5394] flex-shrink-0" />
                        <div className="min-w-0">
                            <p className="font-medium text-[#1A2332] text-sm sm:text-base">
                                {t('admin.nav.bookings')}
                            </p>
                            <p className="text-xs sm:text-sm text-[#8FA0B4] truncate">
                                {t('admin.dashboard.pendingShortCount', {
                                    count: stats.bookings.pending,
                                })}
                            </p>
                        </div>
                    </button>
                    <button
                        onClick={() => handleCardClick('/admin#patients')}
                        className="flex items-center gap-2 sm:gap-3 p-3 sm:p-4 border border-[#DDE2E8] rounded-lg hover:border-[#1D5394] hover:bg-[#EAF1FB] text-left"
                    >
                        <UserCheck className="w-4 h-4 sm:w-5 sm:h-5 text-[#1D5394] flex-shrink-0" />
                        <div className="min-w-0">
                            <p className="font-medium text-[#1A2332] text-sm sm:text-base">
                                {t('admin.dashboard.patient')}
                            </p>
                            <p className="text-xs sm:text-sm text-[#8FA0B4] truncate">
                                {t('admin.dashboard.addNew')}
                            </p>
                        </div>
                    </button>
                    <button
                        onClick={() => handleCardClick('/admin#procedures')}
                        className="flex items-center gap-2 sm:gap-3 p-3 sm:p-4 border border-[#DDE2E8] rounded-lg hover:border-[#1D5394] hover:bg-[#EAF1FB] text-left"
                    >
                        <Stethoscope className="w-4 h-4 sm:w-5 sm:h-5 text-[#1D5394] flex-shrink-0" />
                        <div className="min-w-0">
                            <p className="font-medium text-[#1A2332] text-sm sm:text-base">
                                {t('admin.dashboard.procedure')}
                            </p>
                            <p className="text-xs sm:text-sm text-[#8FA0B4] truncate">
                                {t('admin.dashboard.new')}
                            </p>
                        </div>
                    </button>
                    <button
                        onClick={() => handleCardClick('/admin#prices')}
                        className="flex items-center gap-2 sm:gap-3 p-3 sm:p-4 border border-[#DDE2E8] rounded-lg hover:border-[#1D5394] hover:bg-[#EAF1FB] text-left"
                    >
                        <DollarSign className="w-4 h-4 sm:w-5 sm:h-5 text-[#1D5394] flex-shrink-0" />
                        <div className="min-w-0">
                            <p className="font-medium text-[#1A2332] text-sm sm:text-base">
                                {t('admin.dashboard.prices')}
                            </p>
                            <p className="text-xs sm:text-sm text-[#8FA0B4] truncate">
                                {t('admin.dashboard.update')}
                            </p>
                        </div>
                    </button>
                </div>
            </div>

            {/* Recent Activity */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5 mt-5">
                <div className="bg-white border border-[#E8ECF0] rounded-xl shadow-[0_1px_4px_rgba(45,65,90,0.08)] p-4 sm:p-6">
                    <h3 className="text-xs font-semibold text-[#5A6A7E] uppercase tracking-widest mb-4">
                        {t('admin.dashboard.todayVisits')}
                    </h3>
                    <div className="space-y-2">
                        {stats.upcomingToday.length === 0 ? (
                            <div className="text-center py-8 text-[#8FA0B4]">
                                <Calendar className="mx-auto h-10 w-10 text-[#DDE2E8] mb-3" />
                                <p className="text-sm">{t('admin.dashboard.noVisitsToday')}</p>
                                <p className="text-xs mt-1">
                                    {t('admin.dashboard.visitsWillAppear')}
                                </p>
                            </div>
                        ) : (
                            stats.upcomingToday.map((booking) => (
                                <div
                                    key={booking.id}
                                    className="flex items-center justify-between p-3 bg-[#F7F9FB] rounded-lg"
                                >
                                    <div>
                                        <p className="font-medium text-[#1A2332] text-sm">
                                            {booking.customer_name}
                                        </p>
                                        <p className="text-xs text-[#5A6A7E]">
                                            {booking.service_name ||
                                                t('admin.dashboard.consultation')}
                                        </p>
                                        {booking.staff_name && (
                                            <p className="text-xs text-[#8FA0B4]">
                                                {booking.staff_name}
                                            </p>
                                        )}
                                    </div>
                                    <div className="text-right">
                                        <p className="text-sm font-semibold text-[#1D5394]">
                                            {booking.booking_time}
                                        </p>
                                        <span
                                            className={`px-2 py-0.5 text-xs rounded-full font-medium ${
                                                booking.status === 'confirmed'
                                                    ? 'bg-[#EAF6EF] text-[#0F7A52]'
                                                    : 'bg-[#FBF3EA] text-[#A0620D]'
                                            }`}
                                        >
                                            {getBookingStatusLabel(booking.status)}
                                        </span>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                <div className="bg-white border border-[#E8ECF0] rounded-xl shadow-[0_1px_4px_rgba(45,65,90,0.08)] p-4 sm:p-6">
                    <h3 className="text-xs font-semibold text-[#5A6A7E] uppercase tracking-widest mb-4">
                        {t('admin.dashboard.recentBookings')}
                    </h3>
                    <div className="space-y-2">
                        {stats.recentBookings.length === 0 ? (
                            <div className="text-center py-8 text-[#8FA0B4]">
                                <Calendar className="mx-auto h-10 w-10 text-[#DDE2E8] mb-3" />
                                <p className="text-sm">{t('admin.dashboard.noBookings')}</p>
                                <p className="text-xs mt-1">
                                    {t('admin.dashboard.newBookingsWillAppear')}
                                </p>
                            </div>
                        ) : (
                            stats.recentBookings.slice(0, 5).map((booking) => (
                                <div
                                    key={booking.id}
                                    className="flex items-center justify-between p-3 bg-[#F7F9FB] rounded-lg"
                                >
                                    <div>
                                        <p className="font-medium text-[#1A2332] text-sm">
                                            {booking.customer_name}
                                        </p>
                                        <p className="text-xs text-[#5A6A7E]">
                                            {booking.service_name ||
                                                t('admin.dashboard.consultation')}
                                        </p>
                                        <p className="text-xs text-[#8FA0B4]">
                                            {new Date(booking.booking_date).toLocaleDateString(
                                                'pl-PL'
                                            )}{' '}
                                            &bull; {booking.booking_time}
                                        </p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-sm font-semibold text-[#1D5394]">
                                            {booking.amount.toFixed(2)} PLN
                                        </p>
                                        <span
                                            className={`px-2 py-0.5 text-xs rounded-full font-medium ${
                                                booking.status === 'confirmed'
                                                    ? 'bg-[#EAF6EF] text-[#0F7A52]'
                                                    : booking.status === 'pending'
                                                      ? 'bg-[#FBF3EA] text-[#A0620D]'
                                                      : 'bg-[#F0F4F8] text-[#6B7C93]'
                                            }`}
                                        >
                                            {booking.status === 'confirmed' ||
                                            booking.status === 'pending'
                                                ? getBookingStatusLabel(booking.status)
                                                : booking.status}
                                        </span>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                <div className="bg-white border border-[#E8ECF0] rounded-xl shadow-[0_1px_4px_rgba(45,65,90,0.08)] p-4 sm:p-6">
                    <h3 className="text-xs font-semibold text-[#5A6A7E] uppercase tracking-widest mb-4">
                        {t('admin.dashboard.popularCategories')}
                    </h3>
                    <div className="space-y-2">
                        {stats.bookingsByCategory.length === 0 ? (
                            <div className="text-center py-8 text-[#8FA0B4]">
                                <TrendingUp className="mx-auto h-10 w-10 text-[#DDE2E8] mb-3" />
                                <p className="text-sm">{t('admin.dashboard.noData')}</p>
                                <p className="text-xs mt-1">
                                    {t('admin.dashboard.statsWillAppear')}
                                </p>
                            </div>
                        ) : (
                            stats.bookingsByCategory.slice(0, 5).map((category, index) => (
                                <div
                                    key={category.category}
                                    className="flex items-center justify-between p-3 bg-[#F7F9FB] rounded-lg"
                                >
                                    <div className="flex items-center gap-3">
                                        <div className="w-7 h-7 rounded-full bg-[#EAF1FB] flex items-center justify-center text-[#1D5394] font-bold text-xs">
                                            {index + 1}
                                        </div>
                                        <div>
                                            <p className="font-medium text-[#1A2332] text-sm">
                                                {category.category}
                                            </p>
                                            <p className="text-xs text-[#5A6A7E]">
                                                {t('admin.dashboard.visitsCount', {
                                                    count: category.count,
                                                })}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-sm font-semibold text-[#1D5394]">
                                            {(category.revenue / 1000).toFixed(1)}k PLN
                                        </p>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>

            {/* Revenue Overview */}
            <div className="bg-white border border-[#E8ECF0] rounded-xl shadow-[0_1px_4px_rgba(45,65,90,0.08)] p-5 sm:p-6 mt-5">
                <div className="flex items-center justify-between mb-5">
                    <h3 className="text-xs font-semibold text-[#5A6A7E] uppercase tracking-widest">
                        {t('admin.dashboard.revenueOverview')}
                    </h3>
                    {revenueReport && <BarChart3 size={18} className="text-[#8FA0B4]" />}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="text-center">
                        <p className="text-xs text-[#8FA0B4] uppercase tracking-wide mb-1">
                            {t('admin.dashboard.last7Days')}
                        </p>
                        <p className="text-2xl font-bold text-[#1D5394]">
                            {(stats.revenue.last7Days / 1000).toFixed(1)}k PLN
                        </p>
                        <p className="text-xs text-[#8FA0B4] mt-1">
                            {stats.revenue.last7Days > 0 ? '+' : ''}
                            {((stats.revenue.last7Days / stats.revenue.last30Days) * 100).toFixed(
                                1
                            )}
                            {t('admin.dashboard.of30Days')}
                        </p>
                    </div>
                    <div className="text-center">
                        <p className="text-xs text-[#8FA0B4] uppercase tracking-wide mb-1">
                            {t('admin.dashboard.last30Days')}
                        </p>
                        <p className="text-2xl font-bold text-[#0F7A52]">
                            {(stats.revenue.last30Days / 1000).toFixed(1)}k PLN
                        </p>
                        <p className="text-xs text-[#8FA0B4] mt-1">
                            {t('admin.dashboard.mainPeriod')}
                        </p>
                    </div>
                    <div className="text-center">
                        <p className="text-xs text-[#8FA0B4] uppercase tracking-wide mb-1">
                            {t('admin.dashboard.totalRevenue')}
                        </p>
                        <p className="text-2xl font-bold text-[#1A2332]">
                            {(stats.revenue.total / 1000).toFixed(1)}k PLN
                        </p>
                        <p className="text-xs text-[#8FA0B4] mt-1">
                            {t('admin.dashboard.allTime')}
                        </p>
                    </div>
                </div>

                {/* Detailed Revenue Report */}
                {revenueReport && (
                    <div className="mt-6 pt-6 border-t border-[#E8ECF0] space-y-6">
                        {/* Daily Revenue Chart */}
                        {revenueReport.dailyRevenue.length > 0 && (
                            <div>
                                <h4 className="text-xs font-semibold text-[#5A6A7E] uppercase tracking-widest mb-3">
                                    {t('admin.dashboard.dailyRevenue')}
                                </h4>
                                <div className="flex items-end gap-0.5 h-28">
                                    {revenueReport.dailyRevenue.slice(-14).map((day) => {
                                        const maxRevenue = Math.max(
                                            ...revenueReport.dailyRevenue
                                                .slice(-14)
                                                .map((d) => d.revenue)
                                        );
                                        const height =
                                            maxRevenue > 0 ? (day.revenue / maxRevenue) * 100 : 0;
                                        return (
                                            <div
                                                key={day.date}
                                                className="flex-1 flex flex-col items-center gap-1"
                                                title={`${new Date(day.date).toLocaleDateString('pl-PL')}: ${day.revenue.toFixed(0)} PLN (${day.bookings} rez.)`}
                                            >
                                                <div
                                                    className="w-full bg-[#1D5394]/50 rounded-t hover:bg-[#1D5394] min-h-[2px]"
                                                    style={{ height: `${Math.max(height, 2)}%` }}
                                                />
                                                <span className="text-[9px] text-[#8FA0B4] whitespace-nowrap">
                                                    {new Date(day.date).toLocaleDateString(
                                                        'pl-PL',
                                                        { day: 'numeric', month: 'short' }
                                                    )}
                                                </span>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {/* Category & Staff Breakdown */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {revenueReport.categoryRevenue.length > 0 && (
                                <div>
                                    <h4 className="text-xs font-semibold text-[#5A6A7E] uppercase tracking-widest mb-3">
                                        {t('admin.dashboard.byCategory')}
                                    </h4>
                                    <div className="space-y-2">
                                        {revenueReport.categoryRevenue.slice(0, 5).map((cat) => (
                                            <div
                                                key={cat.category}
                                                className="flex items-center justify-between p-2.5 bg-[#F7F9FB] rounded-lg text-sm"
                                            >
                                                <span className="text-[#1A2332] font-medium">
                                                    {cat.category}
                                                </span>
                                                <div className="text-right">
                                                    <span className="text-[#1D5394] font-semibold">
                                                        {(cat.revenue / 1000).toFixed(1)}k
                                                    </span>
                                                    <span className="text-[#8FA0B4] ml-2">
                                                        ({cat.bookings})
                                                    </span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {revenueReport.staffRevenue.length > 0 && (
                                <div>
                                    <h4 className="text-xs font-semibold text-[#5A6A7E] uppercase tracking-widest mb-3">
                                        {t('admin.dashboard.byDoctor')}
                                    </h4>
                                    <div className="space-y-2">
                                        {revenueReport.staffRevenue.slice(0, 5).map((staff) => (
                                            <div
                                                key={staff.staff_name}
                                                className="flex items-center justify-between p-2.5 bg-[#F7F9FB] rounded-lg text-sm"
                                            >
                                                <span className="text-[#1A2332] font-medium">
                                                    {staff.staff_name}
                                                </span>
                                                <div className="text-right">
                                                    <span className="text-[#0F7A52] font-semibold">
                                                        {(staff.revenue / 1000).toFixed(1)}k
                                                    </span>
                                                    <span className="text-[#8FA0B4] ml-2">
                                                        ({staff.bookings})
                                                    </span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

function getColorClasses(color: string) {
    const colors: Record<string, string> = {
        purple: 'bg-[#EAF1FB] text-[#1D5394]',
        blue: 'bg-[#EAF1FB] text-[#1D5394]',
        green: 'bg-[#EAF6EF] text-[#0F7A52]',
        orange: 'bg-[#FBF3EA] text-[#A0620D]',
    };
    return colors[color] || colors.purple;
}
