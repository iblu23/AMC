import { useNavigate } from 'react-router-dom';
import { Calendar, Users, Newspaper, Image, ArrowRight } from 'lucide-react';

interface DashboardStats {
  totalBookings: number;
  pendingBookings: number;
  totalStaff: number;
  totalNews: number;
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
      value: stats.totalBookings,
      subtitle: `${stats.pendingBookings} oczekujących`,
      color: 'purple',
      icon: Calendar,
      route: '/admin#bookings',
    },
    {
      id: 'staff',
      title: 'Zespół',
      value: stats.totalStaff,
      subtitle: 'aktywnych członków',
      color: 'blue',
      icon: Users,
      route: '/admin#staff',
    },
    {
      id: 'news',
      title: 'Aktualności',
      value: stats.totalNews,
      subtitle: 'opublikowanych',
      color: 'green',
      icon: Newspaper,
      route: '/admin#news',
    },
    {
      id: 'gallery',
      title: 'Galeria',
      value: '-',
      subtitle: 'zdjęć',
      color: 'orange',
      icon: Image,
      route: '/admin#images',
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
              <div className={`w-12 h-12 rounded-lg ${getColorClasses(card.color)} flex items-center justify-center`}>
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
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            onClick={() => handleCardClick('/admin#bookings')}
            className="flex items-center gap-3 p-4 border border-gray-200 rounded-lg hover:border-purple-500 hover:bg-purple-50 transition-colors text-left"
          >
            <Calendar className="w-5 h-5 text-purple-600" />
            <div>
              <p className="font-medium text-gray-900">Sprawdź rezerwacje</p>
              <p className="text-sm text-gray-500">Zarządzaj nowymi wizytami</p>
            </div>
          </button>
          <button
            onClick={() => handleCardClick('/admin#staff')}
            className="flex items-center gap-3 p-4 border border-gray-200 rounded-lg hover:border-purple-500 hover:bg-purple-50 transition-colors text-left"
          >
            <Users className="w-5 h-5 text-purple-600" />
            <div>
              <p className="font-medium text-gray-900">Dodaj członka zespołu</p>
              <p className="text-sm text-gray-500">Zarządzaj personelem</p>
            </div>
          </button>
          <button
            onClick={() => handleCardClick('/admin#news')}
            className="flex items-center gap-3 p-4 border border-gray-200 rounded-lg hover:border-purple-500 hover:bg-purple-50 transition-colors text-left"
          >
            <Newspaper className="w-5 h-5 text-purple-600" />
            <div>
              <p className="font-medium text-gray-900">Dodaj artykuł</p>
              <p className="text-sm text-gray-500">Publikuj aktualności</p>
            </div>
          </button>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Ostatnie rezerwacje</h3>
          <div className="space-y-3">
            <div className="text-center py-8 text-gray-500">
              <Calendar className="mx-auto h-12 w-12 text-gray-300 mb-4" />
              <p>Brak rezerwacji</p>
              <p className="text-sm">Nowe rezerwacje pojawią się tutaj</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">System status</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Backend API</span>
              <span className="px-2 py-1 bg-green-100 text-green-700 text-xs rounded-full">Online</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Baza danych</span>
              <span className="px-2 py-1 bg-green-100 text-green-700 text-xs rounded-full">Połączona</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Płatności Stripe</span>
              <span className="px-2 py-1 bg-yellow-100 text-yellow-700 text-xs rounded-full">Test</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Przesyłanie plików</span>
              <span className="px-2 py-1 bg-green-100 text-green-700 text-xs rounded-full">Aktywne</span>
            </div>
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
