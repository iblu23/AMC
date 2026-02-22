import { useState, useEffect, useRef, memo } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Menu, X, ChevronDown } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { useOptimizedScroll } from '../hooks/useOptimizedScroll';
import { useNavigationScroll } from '../hooks/useNavigationScroll';
import _logo from '../../icons/logo.png';
const logo = typeof _logo === 'string' ? _logo : (_logo as { src: string }).src;

const LandingHeader = memo(() => {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const scrolled = useOptimizedScroll(20);
    const pathname = usePathname();
    const router = useRouter();
    const { t, i18n } = useTranslation();
    const [langOpen, setLangOpen] = useState(false);

    // Navigation scrolling hook for desktop
    const desktopNavScroll = useNavigationScroll({
        isMenuOpen: false,
        enableHoverScroll: true,
        enableTouchScroll: false,
    });

    // Close menu when route changes
    useEffect(() => {
        setIsMenuOpen(false);
        setLangOpen(false);
    }, [pathname]);

    const navBarRef = useRef<HTMLDivElement>(null);

    const availableLanguages = [
        { code: 'pl', label: t('language.pl'), flag: '🇵🇱' },
        { code: 'en', label: t('language.en'), flag: '🇬🇧' },
        { code: 'de', label: t('language.de'), flag: '🇩🇪' },
    ];

    const currentLanguage = (i18n.resolvedLanguage || i18n.language || 'pl').split('-')[0];
    const currentLangObj =
        availableLanguages.find((l) => l.code === currentLanguage) || availableLanguages[0];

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

    const handleLanguageChange = (language: string) => {
        setLangOpen(false);
        setIsMenuOpen(false);

        // Strip current locale prefix from pathname to get the bare path
        const locales = ['pl', 'en', 'de'];
        const currentPath = pathname || '/';
        let barePath = currentPath;
        for (const loc of locales) {
            if (currentPath === `/${loc}`) {
                barePath = '/';
                break;
            }
            if (currentPath.startsWith(`/${loc}/`)) {
                barePath = currentPath.slice(loc.length + 1);
                break;
            }
        }

        // For default locale (pl), next-intl uses localePrefix: 'as-needed' so no prefix
        // For other locales, prepend the locale
        const newPath = language === 'pl' ? barePath : `/${language}${barePath}`;
        router.push(newPath);
    };

    return (
        <motion.header
            className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ease-out ${
                scrolled ? 'py-2' : 'py-4 sm:py-6'
            }`}
            initial={{ y: -100 }}
            animate={{ y: 0 }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        >
            <div className="w-full mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
                <div
                    className={`relative mx-auto transition-all duration-500 rounded-full px-4 sm:px-6 py-2 sm:py-3 flex items-center justify-between
                        ${
                            scrolled
                                ? 'bg-white/70 dark:bg-slate-900/70 backdrop-blur-xl shadow-lg border border-white/20 dark:border-white/10'
                                : 'bg-white/30 dark:bg-slate-900/30 backdrop-blur-md border border-white/10 dark:border-white/5'
                        }`}
                >
                    {/* Logo Section */}
                    <div className="flex-shrink-0 relative z-50">
                        <Link href="/" className="flex items-center gap-2 group">
                            <motion.img
                                src={logo}
                                alt="Art Medical Center"
                                className="h-8 w-auto sm:h-10"
                                width={160}
                                height={40}
                                whileHover={{ scale: 1.05 }}
                                transition={{ type: 'spring', stiffness: 400, damping: 10 }}
                            />
                        </Link>
                    </div>

                    {/* Desktop Navigation */}
                    <div
                        ref={navBarRef}
                        className="hidden lg:flex items-center flex-1 justify-center px-4"
                    >
                        <nav ref={desktopNavScroll.navRef} className="flex items-center space-x-1">
                            {navItems.map((item) => {
                                const isActive = pathname === item.href;
                                return (
                                    <Link
                                        key={item.href}
                                        href={item.href}
                                        className="relative px-4 py-2 rounded-full group outline-none"
                                    >
                                        {isActive && (
                                            <motion.div
                                                layoutId="nav-pill"
                                                className="absolute inset-0 bg-primary/10 dark:bg-primary/20 rounded-full"
                                                transition={{
                                                    type: 'spring',
                                                    bounce: 0.2,
                                                    duration: 0.6,
                                                }}
                                            />
                                        )}
                                        <span
                                            className={`relative text-sm font-medium tracking-wide transition-colors duration-200 ${
                                                isActive
                                                    ? 'text-primary font-semibold'
                                                    : 'text-foreground/70 group-hover:text-primary'
                                            }`}
                                        >
                                            {t(item.labelKey)}
                                        </span>
                                        {isActive && (
                                            <motion.span
                                                layoutId="nav-underline"
                                                className="absolute bottom-1.5 left-4 right-4 h-0.5 bg-primary rounded-full opacity-60"
                                                transition={{
                                                    type: 'spring',
                                                    bounce: 0.2,
                                                    duration: 0.6,
                                                }}
                                            />
                                        )}
                                        <div className="absolute inset-0 rounded-full bg-white/50 dark:bg-white/5 opacity-0 group-hover:opacity-100 transition-opacity duration-200 scale-95 group-hover:scale-100" />
                                    </Link>
                                );
                            })}
                        </nav>
                    </div>

                    {/* Right Action Section */}
                    <div className="flex items-center gap-3 relative z-50">
                        {/* Language Switcher */}
                        <div className="relative">
                            <motion.button
                                onClick={() => setLangOpen(!langOpen)}
                                className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/40 dark:bg-white/5 backdrop-blur-sm border border-white/20 hover:bg-white/60 dark:hover:bg-white/10 transition-colors"
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                aria-label={t('language.switcherLabel', {
                                    defaultValue: 'Zmień język na {{language}}',
                                    language: currentLangObj.label,
                                })}
                            >
                                <span className="text-lg leading-none">{currentLangObj.flag}</span>

                                <ChevronDown
                                    size={12}
                                    className={`text-foreground/60 transition-transform duration-300 ${langOpen ? 'rotate-180' : ''}`}
                                />
                            </motion.button>

                            <AnimatePresence>
                                {langOpen && (
                                    <motion.div
                                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                        animate={{ opacity: 1, y: 0, scale: 1 }}
                                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                                        transition={{ duration: 0.2 }}
                                        className="absolute top-full right-0 mt-2 w-32 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl rounded-2xl shadow-xl border border-white/20 overflow-hidden py-1"
                                    >
                                        {availableLanguages.map((lang) => (
                                            <button
                                                key={lang.code}
                                                onClick={() => handleLanguageChange(lang.code)}
                                                className={`w-full flex items-center gap-3 px-4 py-2 hover:bg-primary/5 transition-colors text-left ${
                                                    currentLanguage === lang.code
                                                        ? 'bg-primary/10 text-primary font-medium'
                                                        : 'text-foreground/80'
                                                }`}
                                            >
                                                <span className="text-lg">{lang.flag}</span>
                                                <span className="text-sm">{lang.label}</span>
                                            </button>
                                        ))}
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>

                        {/* CTA Button */}
                        <div className="hidden md:block">
                            <Link href="/konsultacje">
                                <motion.button
                                    whileHover={{ scale: 1.05 }}
                                    whileTap={{ scale: 0.95 }}
                                    className="relative overflow-hidden rounded-full bg-primary px-6 py-2 text-sm font-medium text-white shadow-lg shadow-primary/25 border border-white/20 group"
                                >
                                    <span className="relative z-10 flex items-center gap-2 tracking-wide uppercase text-xs">
                                        {t('buttons.bookAppointment')}
                                    </span>
                                    <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/20 to-white/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700 ease-in-out" />
                                </motion.button>
                            </Link>
                        </div>

                        {/* Mobile Menu Toggle */}
                        <motion.button
                            onClick={() => setIsMenuOpen(!isMenuOpen)}
                            className="lg:hidden p-2 rounded-full bg-white/40 dark:bg-white/5 backdrop-blur-sm border border-white/20 text-foreground/80"
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.9 }}
                            aria-label={isMenuOpen ? 'Zamknij menu' : 'Otwórz menu'}
                        >
                            {isMenuOpen ? <X size={20} /> : <Menu size={20} />}
                        </motion.button>
                    </div>
                </div>

                {/* Mobile Menu Overlay */}
                <AnimatePresence>
                    {isMenuOpen && (
                        <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.3, ease: 'easeInOut' }}
                            className="lg:hidden overflow-hidden bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl rounded-[2rem] mt-2 border border-white/20 shadow-2xl"
                        >
                            <nav className="flex flex-col p-6 space-y-2">
                                {navItems.map((item, i) => (
                                    <motion.div
                                        key={item.href}
                                        initial={{ opacity: 0, x: -20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: i * 0.05 }}
                                    >
                                        <Link
                                            href={item.href}
                                            className={`block px-4 py-3 rounded-xl text-lg font-medium transition-colors ${
                                                pathname === item.href
                                                    ? 'bg-primary/10 text-primary'
                                                    : 'text-foreground/80 hover:bg-white/50 dark:hover:bg-white/5'
                                            }`}
                                        >
                                            {t(item.labelKey)}
                                        </Link>
                                    </motion.div>
                                ))}
                                <motion.div
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: 0.4 }}
                                    className="pt-4 mt-2 border-t border-white/10"
                                >
                                    <Link
                                        href="/konsultacje"
                                        className="block w-full py-3.5 bg-primary text-white rounded-xl text-center font-medium shadow-lg shadow-primary/20"
                                    >
                                        {t('buttons.bookAppointment')}
                                    </Link>
                                </motion.div>
                            </nav>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </motion.header>
    );
});

LandingHeader.displayName = 'LandingHeader';

export default LandingHeader;
