import { useNavigate } from 'react-router-dom';
import { Calendar, ArrowRight, DollarSign, Stethoscope, UserCheck, TrendingUp } from 'lucide-react';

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

interface DashboardProps {
    stats: DashboardStats;
}

export default function Dashboard({ stats }: DashboardProps) {
    const navigate = useNavigate();

    const statCards = [
        {
            id: 'bookings',
            title: 'Rezerwacje',
            value: stats.bookings.total,
            subtitle: `${stats.bookings.pending} oczekujących`,
            color: 'purple',
            icon: Calendar,
            route: '/admin#bookings',
        },
        {
            id: 'patients',
            title: 'Pacjenci',
            value: stats.counts.patients,
            subtitle: 'zarejestrowanych',
            color: 'blue',
            icon: UserCheck,
            route: '/admin#patients',
        },
        {
            id: 'procedures',
            title: 'Zabiegi',
            value: stats.counts.procedures,
            subtitle: 'aktywnych',
            color: 'green',
            icon: Stethoscope,
            route: '/admin#procedures',
        },
        {
            id: 'revenue',
            title: 'Przychody',
            value: `${(stats.revenue.total / 1000).toFixed(1)}k`,
            subtitle: `ostatnie 30 dni: ${(stats.revenue.last30Days / 1000).toFixed(1)}k`,
            color: 'orange',
            icon: DollarSign,
            route: '/admin#prices',
        },
    ];

    const handleCardClick = (route: string) => {
        const [path, hash] = route.split('#');
        navigate(path);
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
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-900">Panel główny</h2>
                <div className="text-sm text-gray-500">
                    Ostatnia aktualizacja: {new Date().toLocaleTimeString('pl-PL')}
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                {statCards.map((card) => (
                    <div
                        key={card.id}
                        onClick={() => handleCardClick(card.route)}
                        className="bg-white rounded-xl shadow-sm p-6 hover:shadow-md transition-shadow cursor-pointer group"
                    >
                        <div className="flex items-center justify-between mb-4">
                            <div
                                className={`w-12 h-12 rounded-lg ${getColorClasses(card.color)} flex items-center justify-center`}
                            >
                                <card.icon className="w-6 h-6" />
                            </div>
                            <ArrowRight className="w-5 h-5 text-gray-400 group-hover:text-purple-600 transition-colors" />
                        </div>
                        <div className="space-y-1">
                            <h3 className="text-lg font-semibold text-gray-900">{card.title}</h3>
                            <p className="text-2xl font-bold text-gray-900">{card.value}</p>
                            <p className="text-sm text-gray-500">{card.subtitle}</p>
                        </div>
                    </div>
                ))}
            </div>

            {/* Quick Actions */}
            <div className="bg-white rounded-xl shadow-sm p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Szybkie akcje</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <button
                        onClick={() => handleCardClick('/admin#bookings')}
                        className="flex items-center gap-3 p-4 border border-gray-200 rounded-lg hover:border-purple-500 hover:bg-purple-50 transition-colors text-left"
                    >
                        <Calendar className="w-5 h-5 text-purple-600" />
                        <div>
                            <p className="font-medium text-gray-900">Nowe rezerwacje</p>
                            <p className="text-sm text-gray-500">
                                {stats.bookings.pending} oczekujących
                            </p>
                        </div>
                    </button>
                    <button
                        onClick={() => handleCardClick('/admin#patients')}
                        className="flex items-center gap-3 p-4 border border-gray-200 rounded-lg hover:border-purple-500 hover:bg-purple-50 transition-colors text-left"
                    >
                        <UserCheck className="w-5 h-5 text-purple-600" />
                        <div>
                            <p className="font-medium text-gray-900">Dodaj pacjenta</p>
                            <p className="text-sm text-gray-500">Zarządzaj pacjentami</p>
                        </div>
                    </button>
                    <button
                        onClick={() => handleCardClick('/admin#procedures')}
                        className="flex items-center gap-3 p-4 border border-gray-200 rounded-lg hover:border-purple-500 hover:bg-purple-50 transition-colors text-left"
                    >
                        <Stethoscope className="w-5 h-5 text-purple-600" />
                        <div>
                            <p className="font-medium text-gray-900">Nowy zabieg</p>
                            <p className="text-sm text-gray-500">Zarządzaj cennikiem</p>
                        </div>
                    </button>
                    <button
                        onClick={() => handleCardClick('/admin#prices')}
                        className="flex items-center gap-3 p-4 border border-gray-200 rounded-lg hover:border-purple-500 hover:bg-purple-50 transition-colors text-left"
                    >
                        <DollarSign className="w-5 h-5 text-purple-600" />
                        <div>
                            <p className="font-medium text-gray-900">Aktualizuj ceny</p>
                            <p className="text-sm text-gray-500">Zarządzaj cennikiem</p>
                        </div>
                    </button>
                </div>
            </div>

            {/* Recent Activity */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
                <div className="bg-white rounded-xl shadow-sm p-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Dzisiejsze wizyty</h3>
                    <div className="space-y-3">
                        {stats.upcomingToday.length === 0 ? (
                            <div className="text-center py-8 text-gray-500">
                                <Calendar className="mx-auto h-12 w-12 text-gray-300 mb-4" />
                                <p>Brak wizyt na dziś</p>
                                <p className="text-sm">Wszystkie wizyty pojawią się tutaj</p>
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
                                            {booking.service_name || 'Konsultacja'}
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
                                            {booking.status === 'confirmed' ? 'Potw.' : 'Oczek.'}
                                        </span>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                <div className="bg-white rounded-xl shadow-sm p-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">
                        Ostatnie rezerwacje
                    </h3>
                    <div className="space-y-3">
                        {stats.recentBookings.length === 0 ? (
                            <div className="text-center py-8 text-gray-500">
                                <Calendar className="mx-auto h-12 w-12 text-gray-300 mb-4" />
                                <p>Brak rezerwacji</p>
                                <p className="text-sm">Nowe rezerwacje pojawią się tutaj</p>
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
                                            {booking.service_name || 'Konsultacja'}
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
                                            {booking.status === 'confirmed'
                                                ? 'Potw.'
                                                : booking.status === 'pending'
                                                  ? 'Oczek.'
                                                  : booking.status}
                                        </span>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                <div className="bg-white rounded-xl shadow-sm p-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">
                        Popularne kategorie
                    </h3>
                    <div className="space-y-3">
                        {stats.bookingsByCategory.length === 0 ? (
                            <div className="text-center py-8 text-gray-500">
                                <TrendingUp className="mx-auto h-12 w-12 text-gray-300 mb-4" />
                                <p>Brak danych</p>
                                <p className="text-sm">Statystyki pojawią się tutaj</p>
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
                                                {category.count} wizyt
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
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Przegląd przychodów</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="text-center">
                        <p className="text-sm text-gray-500 mb-1">Ostatnie 7 dni</p>
                        <p className="text-2xl font-bold text-purple-600">
                            {(stats.revenue.last7Days / 1000).toFixed(1)}k PLN
                        </p>
                        <p className="text-xs text-gray-400 mt-1">
                            {stats.revenue.last7Days > 0 ? '+' : ''}
                            {((stats.revenue.last7Days / stats.revenue.last30Days) * 100).toFixed(
                                1
                            )}
                            % z 30 dni
                        </p>
                    </div>
                    <div className="text-center">
                        <p className="text-sm text-gray-500 mb-1">Ostatnie 30 dni</p>
                        <p className="text-2xl font-bold text-green-600">
                            {(stats.revenue.last30Days / 1000).toFixed(1)}k PLN
                        </p>
                        <p className="text-xs text-gray-400 mt-1">Główny okres</p>
                    </div>
                    <div className="text-center">
                        <p className="text-sm text-gray-500 mb-1">Całkowity przychód</p>
                        <p className="text-2xl font-bold text-blue-600">
                            {(stats.revenue.total / 1000).toFixed(1)}k PLN
                        </p>
                        <p className="text-xs text-gray-400 mt-1">Wszystkie czasy</p>
                    </div>
                </div>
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
