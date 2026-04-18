'use client';

import { useState, useEffect, useRef, memo, useCallback, type CSSProperties } from 'react';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { Menu, X, ChevronDown } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { useOptimizedScroll } from '../hooks/useOptimizedScroll';
import { useNavigationScroll } from '../hooks/useNavigationScroll';
import { TransitionLink } from './TransitionLink';
import { SharedElement } from './motion/SharedElement';
const logo = '/Napis.svg';
const landingHeaderNavFontFamily = 'var(--font-body, sans-serif)';
const landingHeaderNavTypographyStyle: CSSProperties = {
    fontFamily: landingHeaderNavFontFamily,
    fontKerning: 'none',
    fontVariantLigatures: 'none',
    fontSynthesis: 'none',
    textRendering: 'geometricPrecision',
};

/* ─── Underline reveal animation ─── */
const underlineVariants = {
    rest: { scaleX: 0 },
    hover: { scaleX: 1 },
    active: { scaleX: 1 },
};

/* ─── Nav pill glow animation ─── */
const navGlowVariants = {
    rest: { opacity: 0 },
    hover: { opacity: 1 },
    active: { opacity: 1 },
};

/* ─── Glass nav pill — elevated glassmorphism with warm orchid/plum tones ─── */
const createNavPillStyle = (isActive = false): CSSProperties => ({
    background: isActive
        ? 'linear-gradient(135deg, rgba(255,255,255,0.38) 0%, rgba(var(--beige-orchid-rgb), 0.52) 45%, rgba(var(--beige-plum-rgb), 0.35) 100%)'
        : 'linear-gradient(135deg, rgba(255,255,255,0.22) 0%, rgba(var(--beige-orchid-rgb), 0.32) 45%, rgba(var(--beige-plum-rgb), 0.20) 100%)',
    backdropFilter: 'blur(20px) saturate(1.5)',
    WebkitBackdropFilter: 'blur(20px) saturate(1.5)',
    border: isActive
        ? '1.5px solid rgba(var(--beige-plum-rgb), 0.55)'
        : '1.5px solid rgba(var(--beige-plum-rgb), 0.38)',
    boxShadow: isActive
        ? '0 4px 20px rgba(var(--beige-plum-rgb), 0.22), 0 0 0 1px rgba(var(--beige-plum-rgb), 0.10), inset 0 1px 0 rgba(255,255,255,0.45), inset 0 -1px 0 rgba(var(--beige-orchid-rgb), 0.12)'
        : '0 2px 12px rgba(var(--beige-plum-rgb), 0.12), 0 0 0 1px rgba(var(--beige-plum-rgb), 0.06), inset 0 1px 0 rgba(255,255,255,0.35), inset 0 -1px 0 rgba(var(--beige-orchid-rgb), 0.08)',
});

/* ─── Pill hover glow overlay ─── */
const navPillGlowStyle: CSSProperties = {
    background:
        'linear-gradient(135deg, rgba(255,255,255,0.32) 0%, rgba(var(--beige-orchid-rgb), 0.45) 40%, rgba(var(--beige-plum-rgb), 0.32) 100%)',
};

/* ─── Glass shimmer — top edge light refraction ─── */
const navEdgeShimmerStyle: CSSProperties = {
    background:
        'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.50) 25%, rgba(255,255,255,0.65) 50%, rgba(255,255,255,0.50) 75%, transparent 100%)',
};

/* ─── CTA button with champagne veil + gold accent ─── */
const ctaStyle: CSSProperties = {
    background:
        'linear-gradient(135deg, rgba(var(--beige-richest-rgb), 0.20) 0%, rgba(var(--beige-orchid-rgb), 0.18) 50%, rgba(var(--beige-richest-rgb), 0.25) 100%)',
    backdropFilter: 'blur(20px) saturate(1.5)',
    WebkitBackdropFilter: 'blur(20px) saturate(1.5)',
    border: '1px solid rgba(var(--beige-richest-rgb), 0.35)',
    boxShadow:
        '0 4px 24px rgba(var(--beige-richest-rgb), 0.15), 0 1px 4px rgba(var(--beige-richest-rgb), 0.10), inset 0 1px 0 rgba(255,255,255,0.45)',
};

/* ─── CTA hover glow ─── */
const ctaGlowStyle: CSSProperties = {
    background:
        'linear-gradient(135deg, rgba(255,255,255,0.35) 0%, rgba(var(--beige-richest-rgb), 0.22) 40%, rgba(255,255,255,0.30) 100%)',
};

/* ─── Dropdown glassmorphism ─── */
const dropdownGlassStyle: CSSProperties = {
    background:
        'linear-gradient(135deg, rgba(255,255,255,0.95) 0%, rgba(var(--beige-orchid-rgb), 0.90) 50%, rgba(var(--beige-plum-rgb), 0.22) 100%)',
    border: '1px solid rgba(var(--beige-plum-rgb), 0.25)',
    boxShadow:
        '0 16px 48px rgba(45,32,44,0.14), 0 4px 12px rgba(var(--beige-plum-rgb), 0.12), inset 0 1px 0 rgba(255,255,255,0.45)',
    backdropFilter: 'blur(24px) saturate(1.3)',
    WebkitBackdropFilter: 'blur(24px) saturate(1.3)',
};

/* ─── Dropdown item subtle glass ─── */
const createDropdownItemStyle = (isActive = false): CSSProperties => ({
    background: isActive
        ? 'linear-gradient(135deg, rgba(255,255,255,0.30) 0%, rgba(var(--beige-orchid-rgb), 0.45) 50%, rgba(var(--beige-plum-rgb), 0.28) 100%)'
        : 'linear-gradient(135deg, rgba(255,255,255,0.18) 0%, rgba(var(--beige-orchid-rgb), 0.25) 50%, rgba(var(--beige-plum-rgb), 0.15) 100%)',
    backdropFilter: 'blur(14px) saturate(1.25)',
    WebkitBackdropFilter: 'blur(14px) saturate(1.25)',
    border: isActive
        ? '1px solid rgba(var(--beige-plum-rgb), 0.30)'
        : '1px solid rgba(var(--beige-plum-rgb), 0.15)',
    boxShadow: isActive
        ? 'inset 0 1px 0 rgba(255,255,255,0.35)'
        : 'inset 0 1px 0 rgba(255,255,255,0.25)',
});

type NavItem = {
    labelKey: string;
    href: string;
    skipLocalePrefix?: boolean;
};

const LandingHeader = memo(() => {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const scrolled = useOptimizedScroll(20);
    const pathname = usePathname();
    const router = useRouter();
    const { t, i18n } = useTranslation();
    const [langOpen, setLangOpen] = useState(false);

    const prefetchRoute = useCallback(
        (href: string, skipLocalePrefix = false) => {
            const locale = (i18n.resolvedLanguage || i18n.language || 'pl').split('-')[0];
            const targetPath = skipLocalePrefix ? href : `/${locale}${href}`;
            router.prefetch(targetPath);
        },
        [router, i18n]
    );

    const desktopNavScroll = useNavigationScroll({
        isMenuOpen: false,
        enableHoverScroll: true,
        enableTouchScroll: false,
    });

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

    const navItems: NavItem[] = [
        { labelKey: 'nav.about', href: '/nasze-centrum' },
        { labelKey: 'nav.team', href: '/zespol' },
        { labelKey: 'nav.procedures', href: '/zabiegi' },
        { labelKey: 'nav.patients', href: '/dla-pacjentow' },
        { labelKey: 'nav.pricing', href: '/cennik' },
        { labelKey: 'nav.news', href: '/aktualnosci' },
        { labelKey: 'nav.gallery', href: '/galeria' },
        { labelKey: 'nav.contact', href: '/kontakt' },
    ];

    const normalizedPathname = pathname || '/';
    const pathSegments = normalizedPathname.split('/').filter(Boolean);
    const localePrefix = ['pl', 'en', 'de'].includes(pathSegments[0] || '')
        ? `/${pathSegments[0]}`
        : '';
    const localizeHref = useCallback(
        (href: string, skipLocalePrefix = false) =>
            skipLocalePrefix ? href : `${localePrefix}${href}`,
        [localePrefix]
    );

    const pathMatchesTarget = useCallback((currentPath: string, targetPath: string) => {
        return currentPath === targetPath || currentPath.startsWith(`${targetPath}/`);
    }, []);

    const isNavItemActive = useCallback(
        (item: NavItem) => {
            const primaryHref = localizeHref(item.href, item.skipLocalePrefix === true);
            return pathMatchesTarget(normalizedPathname, primaryHref);
        },
        [localizeHref, normalizedPathname, pathMatchesTarget]
    );

    const handleLanguageChange = async (language: string) => {
        setLangOpen(false);
        setIsMenuOpen(false);

        if (language === currentLanguage) {
            return;
        }

        const currentScrollY = typeof window !== 'undefined' ? window.scrollY : 0;
        await i18n.changeLanguage(language);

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

        const normalizedPath = barePath === '/' ? '' : barePath;
        const newPath = `/${language}${normalizedPath}`;
        if (typeof window !== 'undefined' && window.location.pathname !== newPath) {
            router.replace(newPath, { scroll: false });
            requestAnimationFrame(() => {
                window.scrollTo({ top: currentScrollY, behavior: 'auto' });
            });
        }
    };

    return (
        <>
            <AnimatePresence>
                {isMenuOpen && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.4 }}
                        className="fixed inset-0 z-40 bg-black/10 backdrop-blur-sm xl:hidden"
                        onClick={() => setIsMenuOpen(false)}
                    />
                )}
            </AnimatePresence>

            <motion.header
                className={`fixed top-0 left-0 right-0 z-50 transition-all duration-700 ease-out ${
                    scrolled ? 'py-[0.6rem] sm:py-[0.9rem]' : 'py-[1.2rem] sm:py-6 lg:py-[1.8rem]'
                }`}
                initial={{ y: -100, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
                suppressHydrationWarning
            >
                {/* ── Scroll backdrop — warm frosted glass ─── */}
                <motion.div
                    className="absolute inset-0 pointer-events-none"
                    initial={false}
                    animate={{ opacity: scrolled ? 1 : 0 }}
                    transition={{ duration: 0.6 }}
                >
                    <div
                        className="absolute inset-0 backdrop-blur-2xl"
                        style={{
                            background:
                                'linear-gradient(180deg, rgba(255,255,255,0.88) 0%, rgba(var(--beige-cashmere-rgb), 0.75) 60%, rgba(var(--beige-iris-rgb), 0.65) 100%)',
                        }}
                    />
                    {/* Bottom accent line — warm gradient */}
                    <div
                        className="absolute bottom-0 left-[6%] right-[6%] h-px"
                        style={{
                            background:
                                'linear-gradient(90deg, transparent 0%, rgba(var(--beige-richest-rgb), 0.25) 25%, rgba(var(--beige-plum-rgb), 0.30) 50%, rgba(var(--beige-richest-rgb), 0.25) 75%, transparent 100%)',
                        }}
                    />
                </motion.div>

                <div className="relative w-full mx-auto px-3 sm:px-4 lg:px-5 xl:px-6">
                    {/* ── Layout: Logo absolute-left, Nav true-center, Lang absolute-right ─── */}
                    <div className="relative flex items-center justify-between xl:justify-center min-h-[48px]">
                        {/* ── Left: Logo (absolute on xl for true centering) ── */}
                        <div className="flex items-center flex-shrink-0 relative z-50 xl:absolute xl:left-0">
                            <TransitionLink to="/" className="flex items-center group">
                                <SharedElement layoutId="brand-mark-header">
                                    <motion.span
                                        className={`relative block transition-all duration-700 ${scrolled ? 'h-9 sm:h-10 w-[150px] sm:w-[168px]' : 'h-11 sm:h-14 w-[184px] sm:w-[224px]'}`}
                                        whileHover={{ scale: 1.03 }}
                                        transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                                    >
                                        <Image
                                            src={logo}
                                            alt="Art Medical Center"
                                            fill
                                            priority
                                            loading="eager"
                                            sizes="(max-width: 640px) 168px, 224px"
                                            className="object-contain"
                                        />
                                    </motion.span>
                                </SharedElement>
                            </TransitionLink>
                        </div>

                        {/* ── Center: Navigation (true viewport center) ── */}
                        <div
                            ref={navBarRef}
                            className="hidden xl:flex items-center justify-center z-40 overflow-visible"
                        >
                            <nav
                                ref={desktopNavScroll.navRef}
                                className="desktop-nav-scroll flex items-center gap-1 xl:gap-1 2xl:gap-2 overflow-visible"
                                style={{ scrollbarWidth: 'none' }}
                            >
                                {navItems.map((item) => {
                                    const isActive = isNavItemActive(item);
                                    return (
                                        <motion.div
                                            key={item.href}
                                            initial="rest"
                                            whileHover="hover"
                                            animate={isActive ? 'active' : 'rest'}
                                            className="relative rounded-full"
                                            transition={{
                                                duration: 0.4,
                                                ease: [0.22, 1, 0.36, 1],
                                            }}
                                        >
                                            <TransitionLink
                                                to={item.href}
                                                skipLocalePrefix={item.skipLocalePrefix === true}
                                                onMouseEnter={() =>
                                                    prefetchRoute(
                                                        item.href,
                                                        item.skipLocalePrefix === true
                                                    )
                                                }
                                                className="nav-glow-pill group relative block rounded-full px-5 xl:px-6 2xl:px-7 py-3 xl:py-3.5 overflow-hidden transition-all duration-500 hover:-translate-y-px"
                                                style={createNavPillStyle(isActive)}
                                            >
                                                {/* Hover/Active glow overlay */}
                                                <motion.span
                                                    className="absolute inset-0 rounded-full"
                                                    style={navPillGlowStyle}
                                                    variants={navGlowVariants}
                                                    animate={isActive ? { opacity: 1 } : undefined}
                                                    transition={{
                                                        duration: 0.35,
                                                        ease: [0.22, 1, 0.36, 1],
                                                    }}
                                                />

                                                {/* Top edge shimmer — light refraction */}
                                                <span
                                                    className="absolute inset-x-3 top-0 h-px rounded-full pointer-events-none"
                                                    style={navEdgeShimmerStyle}
                                                />

                                                {/* Nav label — black bold text for visibility */}
                                                <span
                                                    data-testid="landing-header-nav-label"
                                                    className={`relative z-10 text-[0.84rem] xl:text-[0.89rem] tracking-[0.22em] uppercase transition-colors duration-500 whitespace-nowrap ${
                                                        isActive
                                                            ? 'font-black'
                                                            : 'font-bold group-hover:font-black'
                                                    }`}
                                                    style={{
                                                        ...landingHeaderNavTypographyStyle,
                                                        color: '#0a0a0a',
                                                    }}
                                                >
                                                    {t(item.labelKey)}
                                                </span>

                                                {/* Animated underline accent */}
                                                <motion.span
                                                    className="absolute bottom-1.5 left-[18%] right-[18%] h-px"
                                                    style={{
                                                        originX: 0.5,
                                                        background:
                                                            'linear-gradient(90deg, rgba(var(--beige-plum-rgb), 0) 0%, rgba(var(--beige-plum-rgb), 0.70) 50%, rgba(var(--beige-plum-rgb), 0) 100%)',
                                                    }}
                                                    variants={underlineVariants}
                                                    transition={{
                                                        duration: 0.35,
                                                        ease: [0.22, 1, 0.36, 1],
                                                    }}
                                                />
                                            </TransitionLink>
                                        </motion.div>
                                    );
                                })}

                                {/* ── CTA — Champagne gold glass pill ── */}
                                <div className="ml-2 xl:ml-4 2xl:ml-5">
                                    <TransitionLink to="/konsultacje">
                                        <motion.span
                                            className="relative inline-flex items-center justify-center px-6 xl:px-8 2xl:px-10 py-3 xl:py-3.5 rounded-full cursor-pointer overflow-hidden group"
                                            style={ctaStyle}
                                            whileHover={{
                                                scale: 1.04,
                                                boxShadow:
                                                    '0 6px 30px rgba(var(--beige-richest-rgb), 0.22), 0 2px 8px rgba(var(--beige-richest-rgb), 0.14), inset 0 1px 0 rgba(255,255,255,0.5)',
                                            }}
                                            whileTap={{ scale: 0.97 }}
                                        >
                                            {/* Hover glow */}
                                            <motion.span
                                                className="absolute inset-0 rounded-full"
                                                style={ctaGlowStyle}
                                                initial={{ opacity: 0 }}
                                                whileHover={{ opacity: 1 }}
                                                transition={{ duration: 0.4, ease: 'easeOut' }}
                                            />
                                            {/* Top shimmer */}
                                            <span
                                                className="absolute inset-x-3 top-0 h-px rounded-full pointer-events-none"
                                                style={{
                                                    background:
                                                        'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.60) 30%, rgba(255,255,255,0.70) 50%, rgba(255,255,255,0.60) 70%, transparent 100%)',
                                                }}
                                            />
                                            <span
                                                data-testid="landing-header-cta-label"
                                                className="relative z-10 text-[0.84rem] xl:text-[0.89rem] font-black tracking-[0.22em] uppercase whitespace-nowrap transition-colors duration-400"
                                                style={{
                                                    ...landingHeaderNavTypographyStyle,
                                                    color: '#0a0a0a',
                                                }}
                                            >
                                                {t('buttons.bookAppointment')}
                                            </span>
                                        </motion.span>
                                    </TransitionLink>
                                </div>
                            </nav>
                        </div>

                        {/* ── Right: Language + Mobile Menu (absolute on xl for true centering) ── */}
                        <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0 relative z-50 xl:absolute xl:right-0">
                            <div className="relative">
                                <motion.button
                                    onClick={() => setLangOpen(!langOpen)}
                                    className="nav-glow-pill group relative flex items-center gap-1.5 rounded-full px-4 py-2.5 overflow-hidden transition-all duration-500 hover:-translate-y-px"
                                    style={createNavPillStyle(langOpen)}
                                    whileHover={{
                                        scale: 1.03,
                                    }}
                                    whileTap={{ scale: 0.97 }}
                                    aria-label={t('language.switcherLabel', {
                                        language: currentLangObj.label,
                                    })}
                                >
                                    <motion.span
                                        className="absolute inset-0 rounded-full"
                                        style={navPillGlowStyle}
                                        initial={{ opacity: 0 }}
                                        whileHover={{ opacity: 1 }}
                                        animate={{ opacity: langOpen ? 1 : 0 }}
                                        transition={{
                                            duration: 0.35,
                                            ease: [0.22, 1, 0.36, 1],
                                        }}
                                    />
                                    <span
                                        className="absolute inset-x-3 top-0 h-px rounded-full pointer-events-none"
                                        style={navEdgeShimmerStyle}
                                    />
                                    <span
                                        className="relative z-10 text-[0.7rem] font-light tracking-[0.18em] uppercase text-beige-ebony/75"
                                        style={{
                                            ...landingHeaderNavTypographyStyle,
                                        }}
                                    >
                                        {currentLangObj.code}
                                    </span>
                                    <ChevronDown
                                        size={10}
                                        strokeWidth={1.5}
                                        className={`relative z-10 transition-all duration-400 ${langOpen ? 'rotate-180 text-beige-plum' : 'text-beige-plum/70 group-hover:text-beige-plum'}`}
                                    />
                                </motion.button>

                                <AnimatePresence>
                                    {langOpen && (
                                        <motion.div
                                            initial={{ opacity: 0, y: 8, scale: 0.96 }}
                                            animate={{ opacity: 1, y: 0, scale: 1 }}
                                            exit={{ opacity: 0, y: 8, scale: 0.96 }}
                                            transition={{
                                                duration: 0.3,
                                                ease: [0.22, 1, 0.36, 1],
                                            }}
                                            className="absolute top-full right-0 mt-3 w-40 rounded-xl overflow-hidden py-2"
                                            style={dropdownGlassStyle}
                                        >
                                            {availableLanguages.map((lang) => (
                                                <button
                                                    key={lang.code}
                                                    onClick={() => handleLanguageChange(lang.code)}
                                                    className={`mx-2 flex w-[calc(100%-1rem)] items-center gap-3 rounded-full px-4 py-2.5 text-left transition-all duration-300 hover:-translate-y-px ${
                                                        currentLanguage === lang.code
                                                            ? 'text-beige-ebony font-medium'
                                                            : 'text-beige-ebony/70 hover:text-beige-ebony'
                                                    }`}
                                                    style={createDropdownItemStyle(
                                                        currentLanguage === lang.code
                                                    )}
                                                >
                                                    <span className="text-base leading-none">
                                                        {lang.flag}
                                                    </span>
                                                    <span
                                                        className="text-[0.7rem] tracking-[0.1em] font-light uppercase"
                                                        style={{
                                                            ...landingHeaderNavTypographyStyle,
                                                        }}
                                                    >
                                                        {lang.label}
                                                    </span>
                                                </button>
                                            ))}
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>

                            <motion.button
                                onClick={() => setIsMenuOpen(!isMenuOpen)}
                                className="xl:hidden p-2.5 text-beige-ebony/60 hover:text-beige-ebony transition-colors duration-500"
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                aria-label={isMenuOpen ? t('a11y.closeMenu') : t('a11y.openMenu')}
                            >
                                <AnimatePresence mode="wait">
                                    {isMenuOpen ? (
                                        <motion.div
                                            key="close"
                                            initial={{ opacity: 0, rotate: -90 }}
                                            animate={{ opacity: 1, rotate: 0 }}
                                            exit={{ opacity: 0, rotate: 90 }}
                                            transition={{ duration: 0.25 }}
                                        >
                                            <X size={20} strokeWidth={1.5} />
                                        </motion.div>
                                    ) : (
                                        <motion.div
                                            key="menu"
                                            initial={{ opacity: 0, rotate: 90 }}
                                            animate={{ opacity: 1, rotate: 0 }}
                                            exit={{ opacity: 0, rotate: -90 }}
                                            transition={{ duration: 0.25 }}
                                        >
                                            <Menu size={20} strokeWidth={1.5} />
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </motion.button>
                        </div>
                    </div>
                </div>

                {/* ── Mobile Menu ── */}
                <AnimatePresence>
                    {isMenuOpen && (
                        <motion.div
                            initial={{ opacity: 0, y: -8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -8 }}
                            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                            className="xl:hidden absolute top-full left-0 right-0 mx-4 sm:mx-6 mt-2"
                        >
                            <div
                                className="rounded-2xl overflow-hidden"
                                style={{
                                    ...dropdownGlassStyle,
                                    boxShadow:
                                        '0 24px 56px rgba(45,32,44,0.16), 0 8px 20px rgba(var(--beige-plum-rgb), 0.14), inset 0 1px 0 rgba(255,255,255,0.40)',
                                }}
                            >
                                <div
                                    className="h-px"
                                    style={{
                                        background:
                                            'linear-gradient(90deg, transparent 0%, rgba(var(--beige-plum-rgb), 0.40) 50%, transparent 100%)',
                                    }}
                                />
                                <nav className="flex flex-col py-6 px-2">
                                    {navItems.map((item, i) => {
                                        const isActive = isNavItemActive(item);
                                        return (
                                            <motion.div
                                                key={item.href}
                                                initial={{ opacity: 0, x: -12 }}
                                                animate={{ opacity: 1, x: 0 }}
                                                transition={{
                                                    delay: 0.05 + i * 0.04,
                                                    duration: 0.35,
                                                    ease: [0.22, 1, 0.36, 1],
                                                }}
                                            >
                                                <TransitionLink
                                                    to={item.href}
                                                    skipLocalePrefix={
                                                        item.skipLocalePrefix === true
                                                    }
                                                    className={`group block rounded-full px-6 py-4 text-[0.84rem] tracking-[0.22em] uppercase transition-all duration-400 hover:-translate-y-px ${
                                                        isActive
                                                            ? 'font-black'
                                                            : 'font-bold hover:font-black'
                                                    }`}
                                                    style={{
                                                        ...createNavPillStyle(isActive),
                                                        ...landingHeaderNavTypographyStyle,
                                                        color: '#0a0a0a',
                                                    }}
                                                >
                                                    <span
                                                        data-testid="landing-header-mobile-nav-label"
                                                        className="flex items-center gap-3"
                                                    >
                                                        {isActive && (
                                                            <motion.span
                                                                layoutId="mobile-nav-indicator"
                                                                className="w-5 h-px bg-beige-plum/65"
                                                                transition={{
                                                                    type: 'spring',
                                                                    bounce: 0.15,
                                                                    duration: 0.6,
                                                                }}
                                                            />
                                                        )}
                                                        {t(item.labelKey)}
                                                    </span>
                                                </TransitionLink>
                                            </motion.div>
                                        );
                                    })}
                                    <motion.div
                                        initial={{ opacity: 0, y: 8 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: 0.45, duration: 0.35 }}
                                        className="mt-4 pt-4 mx-6"
                                    >
                                        <div
                                            className="h-px mb-5"
                                            style={{
                                                background:
                                                    'linear-gradient(90deg, transparent 0%, rgba(var(--beige-richest-rgb), 0.20) 50%, transparent 100%)',
                                            }}
                                        />
                                        <TransitionLink
                                            to="/konsultacje"
                                            className="block w-full py-4 rounded-full text-center text-[0.84rem] tracking-[0.22em] uppercase font-black transition-all duration-500 active:scale-[0.97]"
                                            style={{
                                                ...ctaStyle,
                                                ...landingHeaderNavTypographyStyle,
                                            }}
                                        >
                                            {t('buttons.bookAppointment')}
                                        </TransitionLink>
                                    </motion.div>
                                </nav>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </motion.header>
        </>
    );
});

LandingHeader.displayName = 'LandingHeader';

export default LandingHeader;
