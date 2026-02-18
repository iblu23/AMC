'use client';

import { useState } from 'react';

interface ServiceItem {
    id: number;
    name: string;
    price: number;
    durationMinutes: number | null;
}

export function BookingFormClient({
    services,
    submitLabel,
}: {
    services: ServiceItem[];
    submitLabel: string;
}) {
    const [selectedService, setSelectedService] = useState<number | null>(null);
    const [formData, setFormData] = useState({
        customer_name: '',
        customer_email: '',
        customer_phone: '',
        booking_date: '',
        booking_time: '',
        notes: '',
    });
    const [submitting, setSubmitting] = useState(false);
    const [submitted, setSubmitted] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedService) return;
        setSubmitting(true);

        try {
            const res = await fetch('/api/bookings', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...formData, service_id: selectedService }),
            });
            const data = await res.json();
            if (data.success) {
                setSubmitted(true);
            }
        } catch (err) {
            console.error('Booking error:', err);
        } finally {
            setSubmitting(false);
        }
    };

    if (submitted) {
        return (
            <div className="p-6 rounded-2xl bg-green-500/10 text-green-700 border border-green-500/20 text-center">
                <p className="text-lg font-semibold">Rezerwacja została złożona!</p>
                <p className="text-sm mt-2 text-muted-foreground">
                    Skontaktujemy się z Tobą w celu potwierdzenia.
                </p>
            </div>
        );
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-6">
            <div>
                <label htmlFor="service" className="block text-sm font-semibold mb-2">
                    Wybierz usługę
                </label>
                <select
                    id="service"
                    required
                    value={selectedService || ''}
                    onChange={(e) => setSelectedService(parseInt(e.target.value))}
                    className="w-full px-4 py-3 rounded-xl border border-border/30 bg-white/50 dark:bg-white/5 focus:outline-none focus:ring-2 focus:ring-primary/50"
                >
                    <option value="">-- Wybierz --</option>
                    {services.map((s) => (
                        <option key={s.id} value={s.id}>
                            {s.name} — {s.price.toLocaleString('pl-PL')} PLN
                            {s.durationMinutes ? ` (${s.durationMinutes} min)` : ''}
                        </option>
                    ))}
                </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                    <label htmlFor="name" className="block text-sm font-semibold mb-2">
                        Imię i nazwisko
                    </label>
                    <input
                        id="name"
                        type="text"
                        required
                        value={formData.customer_name}
                        onChange={(e) =>
                            setFormData({ ...formData, customer_name: e.target.value })
                        }
                        className="w-full px-4 py-3 rounded-xl border border-border/30 bg-white/50 dark:bg-white/5 focus:outline-none focus:ring-2 focus:ring-primary/50"
                    />
                </div>
                <div>
                    <label htmlFor="email" className="block text-sm font-semibold mb-2">
                        Email
                    </label>
                    <input
                        id="email"
                        type="email"
                        required
                        value={formData.customer_email}
                        onChange={(e) =>
                            setFormData({ ...formData, customer_email: e.target.value })
                        }
                        className="w-full px-4 py-3 rounded-xl border border-border/30 bg-white/50 dark:bg-white/5 focus:outline-none focus:ring-2 focus:ring-primary/50"
                    />
                </div>
            </div>

            <div>
                <label htmlFor="phone" className="block text-sm font-semibold mb-2">
                    Telefon
                </label>
                <input
                    id="phone"
                    type="tel"
                    required
                    value={formData.customer_phone}
                    onChange={(e) =>
                        setFormData({ ...formData, customer_phone: e.target.value })
                    }
                    className="w-full px-4 py-3 rounded-xl border border-border/30 bg-white/50 dark:bg-white/5 focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                    <label htmlFor="date" className="block text-sm font-semibold mb-2">
                        Data
                    </label>
                    <input
                        id="date"
                        type="date"
                        required
                        value={formData.booking_date}
                        onChange={(e) =>
                            setFormData({ ...formData, booking_date: e.target.value })
                        }
                        className="w-full px-4 py-3 rounded-xl border border-border/30 bg-white/50 dark:bg-white/5 focus:outline-none focus:ring-2 focus:ring-primary/50"
                    />
                </div>
                <div>
                    <label htmlFor="time" className="block text-sm font-semibold mb-2">
                        Godzina
                    </label>
                    <input
                        id="time"
                        type="time"
                        required
                        value={formData.booking_time}
                        onChange={(e) =>
                            setFormData({ ...formData, booking_time: e.target.value })
                        }
                        className="w-full px-4 py-3 rounded-xl border border-border/30 bg-white/50 dark:bg-white/5 focus:outline-none focus:ring-2 focus:ring-primary/50"
                    />
                </div>
            </div>

            <div>
                <label htmlFor="notes" className="block text-sm font-semibold mb-2">
                    Uwagi
                </label>
                <textarea
                    id="notes"
                    rows={3}
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-border/30 bg-white/50 dark:bg-white/5 focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none"
                />
            </div>

            <button
                type="submit"
                disabled={submitting}
                className="w-full py-4 bg-primary text-primary-foreground rounded-full font-semibold text-lg shadow-primary hover:shadow-xl transition-all duration-300 disabled:opacity-50"
            >
                {submitting ? 'Wysyłanie...' : submitLabel}
            </button>
        </form>
    );
}
