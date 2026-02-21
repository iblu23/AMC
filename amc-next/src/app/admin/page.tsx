'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { LayoutDashboard, Users, Newspaper, Image, Calendar, Settings, DollarSign, MessageSquare, Star, Stethoscope } from 'lucide-react';

interface DashboardStats {
  counts: {
    staff: number;
    procedures: number;
    news: number;
    bookings: number;
    patients: number;
    testimonials: number;
  };
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('admin_token');
    if (!token) {
      router.push('/admin/login');
      return;
    }

    fetch('/api/dashboard/stats', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setStats(data.data);
        else if (data.error === 'Unauthorized') router.push('/admin/login');
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [router]);

  const menuItems = [
    { label: 'Zespół', icon: Users, href: '/api/staff', count: stats?.counts.staff },
    { label: 'Zabiegi', icon: Stethoscope, href: '/api/procedures', count: stats?.counts.procedures },
    { label: 'Aktualności', icon: Newspaper, href: '/api/news', count: stats?.counts.news },
    { label: 'Rezerwacje', icon: Calendar, href: '/api/bookings', count: stats?.counts.bookings },
    { label: 'Opinie', icon: Star, href: '/api/testimonials', count: stats?.counts.testimonials },
    { label: 'Pacjenci', icon: Users, href: '/api/patients', count: stats?.counts.patients },
    { label: 'Galeria', icon: Image, href: '/api/gallery-sections' },
    { label: 'Ustawienia', icon: Settings, href: '/api/settings' },
  ];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-gray-400">Ładowanie...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Panel Administracyjny</h1>
            <p className="text-sm text-gray-500">Art Medical Center</p>
          </div>
          <button
            onClick={() => {
              localStorage.removeItem('admin_token');
              document.cookie = 'admin_token=; Max-Age=0; path=/';
              router.push('/admin/login');
            }}
            className="px-4 py-2 text-sm text-gray-600 hover:text-red-600 transition-colors"
          >
            Wyloguj
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {menuItems.map((item) => (
            <div
              key={item.label}
              className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow cursor-pointer"
            >
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-lg bg-purple-50 flex items-center justify-center">
                  <item.icon className="w-5 h-5 text-purple-600" />
                </div>
                <h3 className="font-semibold text-gray-900">{item.label}</h3>
              </div>
              {item.count !== undefined && (
                <p className="text-2xl font-bold text-purple-700">{item.count}</p>
              )}
              <p className="text-xs text-gray-400 mt-1">API: {item.href}</p>
            </div>
          ))}
        </div>

        <div className="mt-8 bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <h2 className="text-lg font-semibold mb-4">Informacje</h2>
          <p className="text-sm text-gray-500">
            Panel administracyjny jest w trakcie migracji do Next.js 15.
            Pełna funkcjonalność CRUD będzie dostępna wkrótce.
            Obecnie dostępne są endpointy API do zarządzania danymi.
          </p>
        </div>
      </div>
    </div>
  );
}
