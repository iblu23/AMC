'use client';

import { useEffect, useState } from 'react';
import { Calendar, CheckCircle, XCircle, Clock } from 'lucide-react';

interface Booking {
    id: number;
    booking_reference: string;
    customer_name: string;
    customer_email: string;
    booking_date: string;
    booking_time: string;
    status: string;
    payment_status: string;
    amount: number;
    service_name: string | null;
    staff_name: string | null;
}

const statusColors: Record<string, string> = {
    pending: 'bg-yellow-500/10 text-yellow-600',
    confirmed: 'bg-blue-500/10 text-blue-600',
    completed: 'bg-green-500/10 text-green-600',
    cancelled: 'bg-red-500/10 text-red-500',
};
const statusIcons: Record<string, React.ElementType> = {
    pending: Clock,
    confirmed: Calendar,
    completed: CheckCircle,
    cancelled: XCircle,
};

export default function BookingsManager({ token }: { token: string }) {
    const [bookings, setBookings] = useState<Booking[]>([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState<string | null>(null);
    const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

    const load = () => {
        setLoading(true);
        const url = filter ? `/api/bookings?status=${filter}` : '/api/bookings';
        fetch(url, { headers })
            .then((r) => r.json())
            .then((d) => {
                if (d.success) setBookings(d.data);
            })
            .finally(() => setLoading(false));
    };
    useEffect(() => {
        load();
    }, [filter]);

    const updateStatus = async (id: number, status: string) => {
        await fetch(`/api/bookings/${id}`, {
            method: 'PUT',
            headers,
            body: JSON.stringify({ status }),
        });
        load();
    };

    return (
        <div>
            <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold">Rezerwacje</h2>
                <div className="flex gap-2">
                    {[null, 'pending', 'confirmed', 'completed', 'cancelled'].map((s) => (
                        <button
                            key={s ?? 'all'}
                            onClick={() => setFilter(s)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${filter === s ? 'bg-primary text-primary-foreground' : 'bg-muted/50 text-muted-foreground hover:bg-muted'}`}
                        >
                            {s ? s.charAt(0).toUpperCase() + s.slice(1) : 'Wszystkie'}
                        </button>
                    ))}
                </div>
            </div>
            {loading ? (
                <div className="space-y-3">
                    {[1, 2, 3, 4].map((i) => (
                        <div key={i} className="animate-pulse h-20 rounded-xl bg-muted/30" />
                    ))}
                </div>
            ) : (
                <div className="space-y-3">
                    {bookings.map((b) => {
                        const StatusIcon = statusIcons[b.status] || Clock;
                        return (
                            <div
                                key={b.id}
                                className="p-4 bg-white/60 dark:bg-white/5 rounded-xl border border-border/20"
                            >
                                <div className="flex items-start justify-between">
                                    <div>
                                        <div className="flex items-center gap-2 mb-1">
                                            <p className="font-semibold">{b.customer_name}</p>
                                            <span
                                                className={`px-2 py-0.5 text-xs rounded-full flex items-center gap-1 ${statusColors[b.status] || ''}`}
                                            >
                                                <StatusIcon className="w-3 h-3" />
                                                {b.status}
                                            </span>
                                        </div>
                                        <p className="text-sm text-muted-foreground">
                                            {b.booking_reference} ·{' '}
                                            {b.service_name || 'Brak usługi'}
                                            {b.staff_name ? ` · ${b.staff_name}` : ''}
                                        </p>
                                        <p className="text-sm text-muted-foreground">
                                            {new Date(b.booking_date).toLocaleDateString('pl-PL')}{' '}
                                            {b.booking_time?.substring(0, 5)} · {b.amount} PLN ·
                                            Płatność: {b.payment_status}
                                        </p>
                                    </div>
                                    <div className="flex gap-1">
                                        {b.status === 'pending' && (
                                            <button
                                                onClick={() => updateStatus(b.id, 'confirmed')}
                                                className="px-3 py-1 text-xs bg-blue-500/10 text-blue-600 rounded-lg hover:bg-blue-500/20"
                                            >
                                                Potwierdź
                                            </button>
                                        )}
                                        {b.status === 'confirmed' && (
                                            <button
                                                onClick={() => updateStatus(b.id, 'completed')}
                                                className="px-3 py-1 text-xs bg-green-500/10 text-green-600 rounded-lg hover:bg-green-500/20"
                                            >
                                                Zakończ
                                            </button>
                                        )}
                                        {b.status !== 'cancelled' && b.status !== 'completed' && (
                                            <button
                                                onClick={() => updateStatus(b.id, 'cancelled')}
                                                className="px-3 py-1 text-xs bg-red-500/10 text-red-500 rounded-lg hover:bg-red-500/20"
                                            >
                                                Anuluj
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                    {bookings.length === 0 && (
                        <p className="text-center text-muted-foreground py-8">Brak rezerwacji</p>
                    )}
                </div>
            )}
        </div>
    );
}
