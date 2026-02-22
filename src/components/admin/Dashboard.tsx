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
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 mb-6">
                <h2 className="text-xl sm:text-2xl font-bold text-gray-900">
                    {t('admin.dashboard.title')}
                </h2>
                <div className="text-xs sm:text-sm text-gray-500">
                    {t('admin.dashboard.updatedAt')} {new Date().toLocaleTimeString('pl-PL')}
                </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6 mb-8">
                {statCards.map((card) => (
                    <div
                        key={card.id}
                        onClick={() => handleCardClick(card.route)}
                        className="bg-white rounded-xl shadow-sm p-3 sm:p-6 hover:shadow-md transition-shadow cursor-pointer group"
                    >
                        <div className="flex items-center justify-between mb-2 sm:mb-4">
                            <div
                                className={`w-8 h-8 sm:w-12 sm:h-12 rounded-lg ${getColorClasses(card.color)} flex items-center justify-center`}
                            >
                                <card.icon className="w-4 h-4 sm:w-6 sm:h-6" />
                            </div>
                            <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 text-gray-400 group-hover:text-purple-600 transition-colors" />
                        </div>
                        <div className="space-y-0.5 sm:space-y-1">
                            <h3 className="text-sm sm:text-lg font-semibold text-gray-900">
                                {card.title}
                            </h3>
                            <p className="text-lg sm:text-2xl font-bold text-gray-900">
                                {card.value}
                            </p>
                            <p className="text-xs sm:text-sm text-gray-500 truncate">
                                {card.subtitle}
                            </p>
                        </div>
                    </div>
                ))}
            </div>

            {/* Quick Actions */}
            <div className="bg-white rounded-xl shadow-sm p-6">
                <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-4">
                    {t('admin.dashboard.quickActions')}
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
                    <button
                        onClick={() => handleCardClick('/admin#bookings')}
                        className="flex items-center gap-2 sm:gap-3 p-3 sm:p-4 border border-gray-200 rounded-lg hover:border-purple-500 hover:bg-purple-50 transition-colors text-left"
                    >
                        <Calendar className="w-4 h-4 sm:w-5 sm:h-5 text-purple-600 flex-shrink-0" />
                        <div className="min-w-0">
                            <p className="font-medium text-gray-900 text-sm sm:text-base">
                                {t('admin.nav.bookings')}
                            </p>
                            <p className="text-xs sm:text-sm text-gray-500 truncate">
                                {t('admin.dashboard.pendingShortCount', {
                                    count: stats.bookings.pending,
                                })}
                            </p>
                        </div>
                    </button>
                    <button
                        onClick={() => handleCardClick('/admin#patients')}
                        className="flex items-center gap-2 sm:gap-3 p-3 sm:p-4 border border-gray-200 rounded-lg hover:border-purple-500 hover:bg-purple-50 transition-colors text-left"
                    >
                        <UserCheck className="w-4 h-4 sm:w-5 sm:h-5 text-purple-600 flex-shrink-0" />
                        <div className="min-w-0">
                            <p className="font-medium text-gray-900 text-sm sm:text-base">
                                {t('admin.dashboard.patient')}
                            </p>
                            <p className="text-xs sm:text-sm text-gray-500 truncate">
                                {t('admin.dashboard.addNew')}
                            </p>
                        </div>
                    </button>
                    <button
                        onClick={() => handleCardClick('/admin#procedures')}
                        className="flex items-center gap-2 sm:gap-3 p-3 sm:p-4 border border-gray-200 rounded-lg hover:border-purple-500 hover:bg-purple-50 transition-colors text-left"
                    >
                        <Stethoscope className="w-4 h-4 sm:w-5 sm:h-5 text-purple-600 flex-shrink-0" />
                        <div className="min-w-0">
                            <p className="font-medium text-gray-900 text-sm sm:text-base">
                                {t('admin.dashboard.procedure')}
                            </p>
                            <p className="text-xs sm:text-sm text-gray-500 truncate">
                                {t('admin.dashboard.new')}
                            </p>
                        </div>
                    </button>
                    <button
                        onClick={() => handleCardClick('/admin#prices')}
                        className="flex items-center gap-2 sm:gap-3 p-3 sm:p-4 border border-gray-200 rounded-lg hover:border-purple-500 hover:bg-purple-50 transition-colors text-left"
                    >
                        <DollarSign className="w-4 h-4 sm:w-5 sm:h-5 text-purple-600 flex-shrink-0" />
                        <div className="min-w-0">
                            <p className="font-medium text-gray-900 text-sm sm:text-base">
                                {t('admin.dashboard.prices')}
                            </p>
                            <p className="text-xs sm:text-sm text-gray-500 truncate">
                                {t('admin.dashboard.update')}
                            </p>
                        </div>
                    </button>
                </div>
            </div>

            {/* Recent Activity */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6 mt-6">
                <div className="bg-white rounded-xl shadow-sm p-4 sm:p-6">
                    <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-4">
                        {t('admin.dashboard.todayVisits')}
                    </h3>
                    <div className="space-y-3">
                        {stats.upcomingToday.length === 0 ? (
                            <div className="text-center py-8 text-gray-500">
                                <Calendar className="mx-auto h-12 w-12 text-gray-300 mb-4" />
                                <p>{t('admin.dashboard.noVisitsToday')}</p>
                                <p className="text-sm">{t('admin.dashboard.visitsWillAppear')}</p>
                            </div>
                        ) : (
                            stats.upcomingToday.map((booking) => (
                                <div
                                    key={booking.id}
                                    className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                                >
                                    <div>
                                        <p className="font-medium text-gray-900">
                                            {booking.customer_name}
                                        </p>
                                        <p className="text-sm text-gray-500">
                                            {booking.service_name ||
                                                t('admin.dashboard.consultation')}
                                        </p>
                                        {booking.staff_name && (
                                            <p className="text-xs text-gray-400">
                                                {booking.staff_name}
                                            </p>
                                        )}
                                    </div>
                                    <div className="text-right">
                                        <p className="text-sm font-medium text-purple-600">
                                            {booking.booking_time}
                                        </p>
                                        <span
                                            className={`px-2 py-0.5 text-xs rounded-full ${
                                                booking.status === 'confirmed'
                                                    ? 'bg-green-100 text-green-700'
                                                    : 'bg-yellow-100 text-yellow-700'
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

                <div className="bg-white rounded-xl shadow-sm p-4 sm:p-6">
                    <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-4">
                        {t('admin.dashboard.recentBookings')}
                    </h3>
                    <div className="space-y-3">
                        {stats.recentBookings.length === 0 ? (
                            <div className="text-center py-8 text-gray-500">
                                <Calendar className="mx-auto h-12 w-12 text-gray-300 mb-4" />
                                <p>{t('admin.dashboard.noBookings')}</p>
                                <p className="text-sm">
                                    {t('admin.dashboard.newBookingsWillAppear')}
                                </p>
                            </div>
                        ) : (
                            stats.recentBookings.slice(0, 5).map((booking) => (
                                <div
                                    key={booking.id}
                                    className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                                >
                                    <div>
                                        <p className="font-medium text-gray-900">
                                            {booking.customer_name}
                                        </p>
                                        <p className="text-sm text-gray-500">
                                            {booking.service_name ||
                                                t('admin.dashboard.consultation')}
                                        </p>
                                        <p className="text-xs text-gray-400">
                                            {new Date(booking.booking_date).toLocaleDateString(
                                                'pl-PL'
                                            )}{' '}
                                            • {booking.booking_time}
                                        </p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-sm font-medium text-purple-600">
                                            {booking.amount.toFixed(2)} PLN
                                        </p>
                                        <span
                                            className={`px-2 py-0.5 text-xs rounded-full ${
                                                booking.status === 'confirmed'
                                                    ? 'bg-green-100 text-green-700'
                                                    : booking.status === 'pending'
                                                      ? 'bg-yellow-100 text-yellow-700'
                                                      : 'bg-gray-100 text-gray-500'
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

                <div className="bg-white rounded-xl shadow-sm p-4 sm:p-6">
                    <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-4">
                        {t('admin.dashboard.popularCategories')}
                    </h3>
                    <div className="space-y-3">
                        {stats.bookingsByCategory.length === 0 ? (
                            <div className="text-center py-8 text-gray-500">
                                <TrendingUp className="mx-auto h-12 w-12 text-gray-300 mb-4" />
                                <p>{t('admin.dashboard.noData')}</p>
                                <p className="text-sm">{t('admin.dashboard.statsWillAppear')}</p>
                            </div>
                        ) : (
                            stats.bookingsByCategory.slice(0, 5).map((category, index) => (
                                <div
                                    key={category.category}
                                    className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                                >
                                    <div className="flex items-center gap-3">
                                        <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center text-purple-600 font-bold text-sm">
                                            {index + 1}
                                        </div>
                                        <div>
                                            <p className="font-medium text-gray-900">
                                                {category.category}
                                            </p>
                                            <p className="text-sm text-gray-500">
                                                {t('admin.dashboard.visitsCount', {
                                                    count: category.count,
                                                })}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-sm font-medium text-purple-600">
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
            <div className="bg-white rounded-xl shadow-sm p-6 mt-6">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-gray-900">
                        {t('admin.dashboard.revenueOverview')}
                    </h3>
                    {revenueReport && <BarChart3 size={20} className="text-gray-400" />}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="text-center">
                        <p className="text-sm text-gray-500 mb-1">
                            {t('admin.dashboard.last7Days')}
                        </p>
                        <p className="text-2xl font-bold text-purple-600">
                            {(stats.revenue.last7Days / 1000).toFixed(1)}k PLN
                        </p>
                        <p className="text-xs text-gray-400 mt-1">
                            {stats.revenue.last7Days > 0 ? '+' : ''}
                            {((stats.revenue.last7Days / stats.revenue.last30Days) * 100).toFixed(
                                1
                            )}
                            {t('admin.dashboard.of30Days')}
                        </p>
                    </div>
                    <div className="text-center">
                        <p className="text-sm text-gray-500 mb-1">
                            {t('admin.dashboard.last30Days')}
                        </p>
                        <p className="text-2xl font-bold text-green-600">
                            {(stats.revenue.last30Days / 1000).toFixed(1)}k PLN
                        </p>
                        <p className="text-xs text-gray-400 mt-1">
                            {t('admin.dashboard.mainPeriod')}
                        </p>
                    </div>
                    <div className="text-center">
                        <p className="text-sm text-gray-500 mb-1">
                            {t('admin.dashboard.totalRevenue')}
                        </p>
                        <p className="text-2xl font-bold text-blue-600">
                            {(stats.revenue.total / 1000).toFixed(1)}k PLN
                        </p>
                        <p className="text-xs text-gray-400 mt-1">{t('admin.dashboard.allTime')}</p>
                    </div>
                </div>

                {/* Detailed Revenue Report */}
                {revenueReport && (
                    <div className="mt-6 pt-6 border-t space-y-6">
                        {/* Daily Revenue Chart */}
                        {revenueReport.dailyRevenue.length > 0 && (
                            <div>
                                <h4 className="text-sm font-semibold text-gray-700 mb-3">
                                    {t('admin.dashboard.dailyRevenue')}
                                </h4>
                                <div className="flex items-end gap-1 h-32">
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
                                                    className="w-full bg-purple-400 rounded-t hover:bg-purple-500 transition-colors min-h-[2px]"
                                                    style={{ height: `${Math.max(height, 2)}%` }}
                                                />
                                                <span className="text-[9px] text-gray-400 whitespace-nowrap">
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
                                    <h4 className="text-sm font-semibold text-gray-700 mb-3">
                                        {t('admin.dashboard.byCategory')}
                                    </h4>
                                    <div className="space-y-2">
                                        {revenueReport.categoryRevenue.slice(0, 5).map((cat) => (
                                            <div
                                                key={cat.category}
                                                className="flex items-center justify-between p-2 bg-gray-50 rounded-lg text-sm"
                                            >
                                                <span className="text-gray-700 font-medium">
                                                    {cat.category}
                                                </span>
                                                <div className="text-right">
                                                    <span className="text-purple-600 font-medium">
                                                        {(cat.revenue / 1000).toFixed(1)}k
                                                    </span>
                                                    <span className="text-gray-400 ml-2">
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
                                    <h4 className="text-sm font-semibold text-gray-700 mb-3">
                                        {t('admin.dashboard.byDoctor')}
                                    </h4>
                                    <div className="space-y-2">
                                        {revenueReport.staffRevenue.slice(0, 5).map((staff) => (
                                            <div
                                                key={staff.staff_name}
                                                className="flex items-center justify-between p-2 bg-gray-50 rounded-lg text-sm"
                                            >
                                                <span className="text-gray-700 font-medium">
                                                    {staff.staff_name}
                                                </span>
                                                <div className="text-right">
                                                    <span className="text-green-600 font-medium">
                                                        {(staff.revenue / 1000).toFixed(1)}k
                                                    </span>
                                                    <span className="text-gray-400 ml-2">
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
        purple: 'bg-purple-100 text-purple-600',
        blue: 'bg-blue-100 text-blue-600',
        green: 'bg-green-100 text-green-600',
        orange: 'bg-orange-100 text-orange-600',
    };
    return colors[color] || colors.purple;
}
