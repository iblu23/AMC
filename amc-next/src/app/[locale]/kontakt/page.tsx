'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { MapPin, Phone, Mail, Clock } from 'lucide-react';

export default function ContactPage() {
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
                body: JSON.stringify(formData),
            });
            if (res.ok) {
                setSent(true);
                setFormData({ name: '', email: '', phone: '', message: '' });
            }
        } catch (err) {
            console.error('Contact form error:', err);
        } finally {
            setSending(false);
        }
    };

    return (
        <main className="relative z-10 py-20">
            <div className="container mx-auto px-4">
                <div className="text-center mb-16">
                    <p className="text-sm uppercase tracking-[0.3em] text-primary/80 mb-4">
                        {t('nav.contact')}
                    </p>
                    <h1 className="text-4xl md:text-5xl font-semibold">{t('nav.contact')}</h1>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 max-w-6xl mx-auto">
                    {/* Contact Info */}
                    <div className="space-y-8">
                        <div className="flex items-start gap-4">
                            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                                <MapPin className="w-5 h-5 text-primary" />
                            </div>
                            <div>
                                <h3 className="font-semibold mb-1">Adres</h3>
                                <p className="text-muted-foreground">
                                    Art Medical Center
                                    <br />
                                    Szczecin, Polska
                                </p>
                            </div>
                        </div>
                        <div className="flex items-start gap-4">
                            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                                <Phone className="w-5 h-5 text-primary" />
                            </div>
                            <div>
                                <h3 className="font-semibold mb-1">Telefon</h3>
                                <p className="text-muted-foreground">+48 91 XXX XX XX</p>
                            </div>
                        </div>
                        <div className="flex items-start gap-4">
                            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                                <Mail className="w-5 h-5 text-primary" />
                            </div>
                            <div>
                                <h3 className="font-semibold mb-1">Email</h3>
                                <p className="text-muted-foreground">kontakt@artmedicalcenter.pl</p>
                            </div>
                        </div>
                        <div className="flex items-start gap-4">
                            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                                <Clock className="w-5 h-5 text-primary" />
                            </div>
                            <div>
                                <h3 className="font-semibold mb-1">Godziny otwarcia</h3>
                                <p className="text-muted-foreground">
                                    Pon-Pt: 8:00 - 18:00
                                    <br />
                                    Sob: 9:00 - 14:00
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Contact Form */}
                    <form onSubmit={handleSubmit} className="space-y-6">
                        {sent && (
                            <div className="p-4 rounded-xl bg-green-500/10 text-green-700 border border-green-500/20">
                                Wiadomość została wysłana. Dziękujemy!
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
                                className="w-full px-4 py-3 rounded-xl border border-border/30 bg-white/50 dark:bg-white/5 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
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
                                onChange={(e) =>
                                    setFormData({ ...formData, email: e.target.value })
                                }
                                className="w-full px-4 py-3 rounded-xl border border-border/30 bg-white/50 dark:bg-white/5 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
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
                                onChange={(e) =>
                                    setFormData({ ...formData, phone: e.target.value })
                                }
                                className="w-full px-4 py-3 rounded-xl border border-border/30 bg-white/50 dark:bg-white/5 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                            />
                        </div>
                        <div>
                            <label htmlFor="message" className="block text-sm font-semibold mb-2">
                                Wiadomość
                            </label>
                            <textarea
                                id="message"
                                required
                                rows={5}
                                value={formData.message}
                                onChange={(e) =>
                                    setFormData({ ...formData, message: e.target.value })
                                }
                                className="w-full px-4 py-3 rounded-xl border border-border/30 bg-white/50 dark:bg-white/5 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all resize-none"
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={sending}
                            className="w-full py-4 bg-primary text-primary-foreground rounded-full font-semibold text-lg shadow-primary hover:shadow-xl transition-all duration-300 disabled:opacity-50"
                        >
                            {sending ? 'Wysyłanie...' : 'Wyślij wiadomość'}
                        </button>
                    </form>
                </div>
            </div>
        </main>
    );
}
