'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, ChevronDown } from 'lucide-react';
import { useTranslations, useLocale } from 'next-intl';
import { motion, AnimatePresence } from 'framer-motion';

const navItems = [
    { labelKey: 'nav.about', href: '/nasze-centrum' },
    { labelKey: 'nav.team', href: '/zespol' },
    { labelKey: 'nav.procedures', href: '/zabiegi' },
    { labelKey: 'nav.patients', href: '/dla-pacjentow' },
    { labelKey: 'nav.pricing', href: '/cennik' },
    { labelKey: 'nav.news', href: '/aktualnosci' },
    { labelKey: 'nav.gallery', href: '/galeria' },
    { labelKey: 'nav.contact', href: '/kontakt' },
];

const languages = [
    { code: 'pl', flag: '🇵🇱', label: 'Polski' },
    { code: 'en', flag: '🇬🇧', label: 'English' },
    { code: 'de', flag: '🇩🇪', label: 'Deutsch' },
];

export default function LandingHeader() {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const [langOpen, setLangOpen] = useState(false);
    const pathname = usePathname();
    const t = useTranslations();
    const locale = useLocale();

    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 20);
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    useEffect(() => {
        setIsMenuOpen(false);
        setLangOpen(false);
    }, [pathname]);

    const currentLang = languages.find((l) => l.code === locale) || languages[0];

    return (
        <motion.header
            className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ease-out ${scrolled ? 'py-2' : 'py-4 sm:py-6'}`}
            initial={{ y: -100 }}
            animate={{ y: 0 }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        >
            <div className="w-full mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
                <div
                    className={`relative mx-auto transition-all duration-500 rounded-full px-4 sm:px-6 py-2 sm:py-3 flex items-center justify-between ${
                        scrolled
                            ? 'bg-white/70 dark:bg-slate-900/70 backdrop-blur-xl shadow-lg border border-white/20 dark:border-white/10'
                            : 'bg-white/30 dark:bg-slate-900/30 backdrop-blur-md border border-white/10 dark:border-white/5'
                    }`}
                >
                    {/* Logo */}
                    <Link
                        href={`/${locale}`}
                        className="flex items-center gap-2 flex-shrink-0 relative z-50"
                    >
                        <span className="text-xl font-bold text-primary">AMC</span>
                    </Link>

                    {/* Desktop Nav */}
                    <nav className="hidden lg:flex items-center space-x-1 flex-1 justify-center px-4">
                        {navItems.map((item) => {
                            const href = `/${locale}${item.href}`;
                            const isActive = pathname === href;
                            return (
                                <Link
                                    key={item.href}
                                    href={href}
                                    className={`px-3 py-2 rounded-full text-sm font-medium transition-all whitespace-nowrap ${
                                        isActive
                                            ? 'bg-primary/10 text-primary'
                                            : 'text-foreground/70 hover:text-foreground hover:bg-white/40'
                                    }`}
                                >
                                    {t(item.labelKey)}
                                </Link>
                            );
                        })}
                    </nav>

                    {/* Right: Lang + CTA + Mobile toggle */}
                    <div className="flex items-center gap-2 flex-shrink-0">
                        {/* Language Switcher */}
                        <div className="relative">
                            <button
                                onClick={() => setLangOpen(!langOpen)}
                                className="flex items-center gap-1 px-3 py-2 rounded-full text-sm font-medium hover:bg-white/40 transition-all"
                            >
                                <span>{currentLang.flag}</span>
                                <ChevronDown className="w-3 h-3" />
                            </button>
                            <AnimatePresence>
                                {langOpen && (
                                    <motion.div
                                        initial={{ opacity: 0, y: -8 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -8 }}
                                        className="absolute right-0 top-full mt-2 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl rounded-xl shadow-xl border border-white/20 overflow-hidden min-w-[120px]"
                                    >
                                        {languages.map((lang) => (
                                            <Link
                                                key={lang.code}
                                                href={pathname.replace(
                                                    `/${locale}`,
                                                    `/${lang.code}`
                                                )}
                                                className={`flex items-center gap-2 px-4 py-2 text-sm hover:bg-primary/10 transition-colors ${
                                                    locale === lang.code
                                                        ? 'text-primary font-semibold'
                                                        : 'text-foreground/70'
                                                }`}
                                                onClick={() => setLangOpen(false)}
                                            >
                                                <span>{lang.flag}</span>
                                                <span>{lang.label}</span>
                                            </Link>
                                        ))}
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>

                        {/* CTA */}
                        <Link
                            href={`/${locale}/konsultacja`}
                            className="hidden sm:inline-flex items-center px-5 py-2 bg-primary text-primary-foreground rounded-full text-sm font-semibold shadow-primary hover:shadow-xl transition-all"
                        >
                            {t('buttons.bookConsultation')}
                        </Link>

                        {/* Mobile Menu Toggle */}
                        <button
                            onClick={() => setIsMenuOpen(!isMenuOpen)}
                            className="lg:hidden p-2 rounded-full hover:bg-white/40 transition-colors"
                            aria-label="Toggle menu"
                        >
                            {isMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                        </button>
                    </div>
                </div>

                {/* Mobile Menu */}
                <AnimatePresence>
                    {isMenuOpen && (
                        <motion.div
                            initial={{ opacity: 0, y: -20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -20 }}
                            className="lg:hidden mt-2 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl rounded-2xl shadow-xl border border-white/20 p-4"
                        >
                            <nav className="flex flex-col space-y-1">
                                {navItems.map((item) => {
                                    const href = `/${locale}${item.href}`;
                                    return (
                                        <Link
                                            key={item.href}
                                            href={href}
                                            className={`px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                                                pathname === href
                                                    ? 'bg-primary/10 text-primary'
                                                    : 'text-foreground/70 hover:bg-white/40'
                                            }`}
                                        >
                                            {t(item.labelKey)}
                                        </Link>
                                    );
                                })}
                                <Link
                                    href={`/${locale}/konsultacja`}
                                    className="mt-2 px-4 py-3 bg-primary text-primary-foreground rounded-xl text-sm font-semibold text-center"
                                >
                                    {t('buttons.bookConsultation')}
                                </Link>
                            </nav>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </motion.header>
    );
}
