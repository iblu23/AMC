'use client';

import { useActionState } from 'react';
import { submitConsultation } from '@/app/actions/contact';

export function ConsultationForm({ ctaLabel }: { ctaLabel: string }) {
    const [state, action, isPending] = useActionState(submitConsultation, null);

    return (
        <form action={action} className="space-y-6">
            {state?.success && (
                <div className="p-4 rounded-xl bg-green-500/10 text-green-700 border border-green-500/20">
                    Dziękujemy! Skontaktujemy się z Tobą wkrótce.
                </div>
            )}
            {state?.error && (
                <div className="p-4 rounded-xl bg-red-500/10 text-red-700 border border-red-500/20">
                    {state.error}
                </div>
            )}
            <div>
                <label htmlFor="name" className="block text-sm font-semibold mb-2">
                    Imię i nazwisko
                </label>
                <input
                    id="name"
                    name="name"
                    type="text"
                    required
                    className="w-full px-4 py-3 rounded-xl border border-border/30 bg-white/50 dark:bg-white/5 focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
            </div>
            <div>
                <label htmlFor="email" className="block text-sm font-semibold mb-2">
                    Email
                </label>
                <input
                    id="email"
                    name="email"
                    type="email"
                    required
                    className="w-full px-4 py-3 rounded-xl border border-border/30 bg-white/50 dark:bg-white/5 focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
            </div>
            <div>
                <label htmlFor="phone" className="block text-sm font-semibold mb-2">
                    Telefon
                </label>
                <input
                    id="phone"
                    name="phone"
                    type="tel"
                    className="w-full px-4 py-3 rounded-xl border border-border/30 bg-white/50 dark:bg-white/5 focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
            </div>
            <div>
                <label htmlFor="message" className="block text-sm font-semibold mb-2">
                    Wiadomość
                </label>
                <textarea
                    id="message"
                    name="message"
                    rows={4}
                    className="w-full px-4 py-3 rounded-xl border border-border/30 bg-white/50 dark:bg-white/5 focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none"
                />
            </div>
            <button
                type="submit"
                disabled={isPending}
                className="w-full py-4 bg-primary text-primary-foreground rounded-full font-semibold text-lg shadow-primary hover:shadow-xl transition-all duration-300 disabled:opacity-50"
            >
                {isPending ? 'Wysyłanie...' : ctaLabel}
            </button>
        </form>
    );
}
