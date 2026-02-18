'use client';

import Link from 'next/link';
import { Facebook, Instagram, Mail, MapPin, Phone } from 'lucide-react';
import { useTranslations, useLocale } from 'next-intl';

const navigationLinks = [
    { href: '/nasze-centrum', labelKey: 'nav.about' },
    { href: '/zabiegi', labelKey: 'nav.procedures' },
    { href: '/dla-pacjentow', labelKey: 'nav.patients' },
    { href: '/cennik', labelKey: 'nav.pricing' },
    { href: '/kontakt', labelKey: 'nav.contact' },
];

export default function Footer() {
    const t = useTranslations();
    const locale = useLocale();

    return (
        <footer className="bg-transparent border-none pt-6 pb-4 mt-auto relative z-10">
            <div className="max-w-[1600px] mx-auto px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                    {/* Brand */}
                    <div className="space-y-6">
                        <Link href={`/${locale}`} className="flex items-center">
                            <span className="text-2xl font-bold text-primary">
                                Art Medical Center
                            </span>
                        </Link>
                        <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                            {t('hero.description')}
                        </p>
                        <div className="flex gap-4">
                            <a
                                href="https://www.facebook.com/AmcArtMedicalCenter"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-12 h-12 rounded-2xl bg-white dark:bg-slate-800 flex items-center justify-center text-slate-600 hover:text-primary hover:scale-110 transition-all shadow-sm"
                            >
                                <Facebook size={20} />
                            </a>
                            <a
                                href="https://www.instagram.com/amcartmedicalcenter"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-12 h-12 rounded-2xl bg-white dark:bg-slate-800 flex items-center justify-center text-slate-600 hover:text-primary hover:scale-110 transition-all shadow-sm"
                            >
                                <Instagram size={20} />
                            </a>
                        </div>
                    </div>

                    {/* Navigation */}
                    <div>
                        <h3 className="text-slate-900 dark:text-white font-medium uppercase tracking-widest text-sm mb-8">
                            Nawigacja
                        </h3>
                        <ul className="space-y-4">
                            {navigationLinks.map((item) => (
                                <li key={item.href}>
                                    <Link
                                        href={`/${locale}${item.href}`}
                                        className="text-slate-600 dark:text-slate-400 hover:text-primary transition-colors font-medium"
                                    >
                                        {t(item.labelKey)}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Contact */}
                    <div>
                        <h3 className="text-slate-900 dark:text-white font-medium uppercase tracking-widest text-sm mb-8">
                            Kontakt
                        </h3>
                        <ul className="space-y-4">
                            <li className="flex items-start gap-3">
                                <MapPin size={18} className="text-primary mt-0.5 flex-shrink-0" />
                                <span className="text-slate-600 dark:text-slate-400">
                                    Art Medical Center, Szczecin
                                </span>
                            </li>
                            <li className="flex items-start gap-3">
                                <Phone size={18} className="text-primary mt-0.5 flex-shrink-0" />
                                <span className="text-slate-600 dark:text-slate-400">
                                    +48 91 820 20 20 / +48 797 702 401
                                </span>
                            </li>
                            <li className="flex items-start gap-3">
                                <Mail size={18} className="text-primary mt-0.5 flex-shrink-0" />
                                <span className="text-slate-600 dark:text-slate-400">
                                    amc@artmedicalcenter.eu
                                </span>
                            </li>
                        </ul>
                    </div>

                    {/* Hours */}
                    <div>
                        <h3 className="text-slate-900 dark:text-white font-medium uppercase tracking-widest text-sm mb-8">
                            Godziny otwarcia
                        </h3>
                        <ul className="space-y-4 text-slate-600 dark:text-slate-400">
                            <li>Poniedziałek - Piątek: 8:00 - 18:00</li>
                            <li>Sobota: 9:00 - 14:00</li>
                            <li>Niedziela: Zamknięte</li>
                        </ul>
                    </div>
                </div>

                <div className="border-t border-border/20 pt-6 text-center">
                    <p className="text-sm text-slate-500">
                        © {new Date().getFullYear()} Art Medical Center. Wszelkie prawa zastrzeżone.
                    </p>
                </div>
            </div>
        </footer>
    );
}
