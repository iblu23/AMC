import { useState, useEffect } from 'react';
import { adminApi } from '../../services/adminApi';
import { LayoutDashboard, Users, Newspaper, Image, Calendar, Settings, LogOut } from 'lucide-react';

// Sub-components
import AdminLayout from '../../components/AdminLayout';
import Dashboard from './Dashboard';
import StaffManager from './StaffManager';
import NewsManager from './NewsManager';
import ImageManager from './ImageManager';
import BookingManager from './BookingManager';
import ServiceManager from './ServiceManager';

type TabType = 'dashboard' | 'staff' | 'news' | 'images' | 'bookings' | 'services';

interface DashboardStats {
  totalBookings: number;
  pendingBookings: number;
  totalStaff: number;
  totalNews: number;
}

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState<TabType>('dashboard');
  const [user, setUser] = useState<{ name: string; email: string; role: string } | null>(null);
  const [stats, setStats] = useState<DashboardStats>({ totalBookings: 0, pendingBookings: 0, totalStaff: 0, totalNews: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
  }, []);

  useEffect(() => {
    // Handle hash-based navigation
    const handleHashChange = () => {
      const hash = window.location.hash.slice(1);
      if (hash && ['staff', 'news', 'images', 'bookings', 'services'].includes(hash)) {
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
        // No user data, redirect to login
        window.location.href = '/admin/login';
        return;
      }

      // Load stats
      const [staffRes, newsRes, bookingsRes] = await Promise.all([
        adminApi.getStaff().catch(() => ({ data: [] })),
        adminApi.getNews(1, 100, false).catch(() => ({ data: [] })),
        adminApi.getBookings({ limit: 100 }).catch(() => ({ data: [] })),
      ]);

      setStats({
        totalStaff: staffRes.data?.length || 0,
        totalNews: newsRes.data?.length || 0,
        totalBookings: bookingsRes.data?.length || 0,
        pendingBookings: bookingsRes.data?.filter((b: { status: string }) => b.status === 'pending').length || 0,
      });
    } catch (error) {
      console.error('Failed to load dashboard:', error);
      // On authentication error, redirect to login
      window.location.href = '/admin/login';
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    adminApi.clearToken();
    window.location.href = '/admin/login';
  };

  const navItems = [
    { id: 'dashboard' as TabType, label: 'Dashboard', icon: LayoutDashboard },
    { id: 'bookings' as TabType, label: 'Rezerwacje', icon: Calendar },
    { id: 'staff' as TabType, label: 'Zespół', icon: Users },
    { id: 'news' as TabType, label: 'Aktualności', icon: Newspaper },
    { id: 'images' as TabType, label: 'Galeria', icon: Image },
    { id: 'services' as TabType, label: 'Usługi', icon: Settings },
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

  return (
    <AdminLayout>
      <div className="min-h-screen bg-gray-100 flex">
        {/* Sidebar */}
        <aside className="w-64 bg-white shadow-lg flex flex-col">
        <nav className="flex-1 p-4 space-y-2 pt-6">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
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
            <div className="mb-3 text-sm">
              <p className="font-medium text-gray-900">{user.name}</p>
              <p className="text-gray-500">{user.email}</p>
            </div>
          )}
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
          >
            <LogOut size={20} />
            <span>Wyloguj</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-8 overflow-auto">
        {activeTab === 'dashboard' && <Dashboard stats={stats} />}
        {activeTab === 'staff' && <StaffManager />}
        {activeTab === 'news' && <NewsManager />}
        {activeTab === 'images' && <ImageManager />}
        {activeTab === 'bookings' && <BookingManager />}
        {activeTab === 'services' && <ServiceManager />}
      </main>
      </div>
    </AdminLayout>
  );
}
