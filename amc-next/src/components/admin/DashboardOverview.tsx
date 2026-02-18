'use client';

import { useEffect, useState } from 'react';
import { Users, FileText, Calendar, Stethoscope } from 'lucide-react';

interface Stats {
    staff: number;
    procedures: number;
    bookings: { total: number };
    news: number;
    patients: number;
    services: number;
}

export default function DashboardOverview({ token }: { token: string }) {
    const [stats, setStats] = useState<Stats | null>(null);

    useEffect(() => {
        fetch('/api/dashboard/stats', { headers: { Authorization: `Bearer ${token}` } })
            .then((r) => r.json())
            .then((d) => {
                if (d.success) setStats(d.data);
            })
            .catch(console.error);
    }, [token]);

    const cards = stats
        ? [
              { label: 'Zespół', value: stats.staff, icon: Users, color: 'text-blue-500' },
              {
                  label: 'Zabiegi',
                  value: stats.procedures,
                  icon: Stethoscope,
                  color: 'text-purple-500',
              },
              {
                  label: 'Rezerwacje',
                  value: stats.bookings.total,
                  icon: Calendar,
                  color: 'text-green-500',
              },
              { label: 'Artykuły', value: stats.news, icon: FileText, color: 'text-orange-500' },
          ]
        : [];

    return (
        <div>
            <h2 className="text-2xl font-bold mb-6">Dashboard</h2>
            {!stats ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {[1, 2, 3, 4].map((i) => (
                        <div key={i} className="animate-pulse h-28 rounded-2xl bg-muted/30" />
                    ))}
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {cards.map((card) => {
                        const Icon = card.icon;
                        return (
                            <div
                                key={card.label}
                                className="bg-white/60 dark:bg-white/5 rounded-2xl p-6 border border-border/20"
                            >
                                <div className="flex items-center justify-between mb-4">
                                    <p className="text-sm text-muted-foreground">{card.label}</p>
                                    <Icon className={`w-5 h-5 ${card.color}`} />
                                </div>
                                <p className="text-3xl font-bold">{card.value}</p>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
