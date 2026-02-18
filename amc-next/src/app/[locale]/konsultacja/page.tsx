'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';

export default function ConsultationPage() {
    const t = useTranslations();
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        phone: '',
        message: '',
    });
    const [sending, setSending] = useState(false);
    const [sent, setSent] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSending(true);
        try {
            const res = await fetch('/api/contact', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...formData, subject: 'Konsultacja' }),
            });
            if (res.ok) {
                setSent(true);
                setFormData({ name: '', email: '', phone: '', message: '' });
            }
        } catch (err) {
            console.error(err);
        } finally {
            setSending(false);
        }
    };

    return (
        <main className="relative z-10 py-20">
            <div className="container mx-auto px-4 max-w-2xl">
                <div className="text-center mb-16">
                    <p className="text-sm uppercase tracking-[0.3em] text-primary/80 mb-4">
                        {t('nav.consultation')}
                    </p>
                    <h1 className="text-4xl md:text-5xl font-semibold">
                        {t('buttons.bookConsultation')}
                    </h1>
                    <p className="text-muted-foreground mt-4 max-w-lg mx-auto">
                        Umów bezpłatną konsultację online lub telefoniczną z naszym specjalistą.
                    </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                    {sent && (
                        <div className="p-4 rounded-xl bg-green-500/10 text-green-700 border border-green-500/20">
                            Dziękujemy! Skontaktujemy się z Tobą wkrótce.
                        </div>
                    )}
                    <div>
                        <label htmlFor="name" className="block text-sm font-semibold mb-2">
                            Imię i nazwisko
                        </label>
                        <input
                            id="name"
                            type="text"
                            required
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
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
                            value={formData.email}
                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                            className="w-full px-4 py-3 rounded-xl border border-border/30 bg-white/50 dark:bg-white/5 focus:outline-none focus:ring-2 focus:ring-primary/50"
                        />
                    </div>
                    <div>
                        <label htmlFor="phone" className="block text-sm font-semibold mb-2">
                            Telefon
                        </label>
                        <input
                            id="phone"
                            type="tel"
                            value={formData.phone}
                            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                            className="w-full px-4 py-3 rounded-xl border border-border/30 bg-white/50 dark:bg-white/5 focus:outline-none focus:ring-2 focus:ring-primary/50"
                        />
                    </div>
                    <div>
                        <label htmlFor="message" className="block text-sm font-semibold mb-2">
                            Wiadomość
                        </label>
                        <textarea
                            id="message"
                            rows={4}
                            value={formData.message}
                            onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                            className="w-full px-4 py-3 rounded-xl border border-border/30 bg-white/50 dark:bg-white/5 focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none"
                        />
                    </div>
                    <button
                        type="submit"
                        disabled={sending}
                        className="w-full py-4 bg-primary text-primary-foreground rounded-full font-semibold text-lg shadow-primary hover:shadow-xl transition-all duration-300 disabled:opacity-50"
                    >
                        {sending ? 'Wysyłanie...' : t('buttons.bookConsultation')}
                    </button>
                </form>
            </div>
        </main>
    );
}
