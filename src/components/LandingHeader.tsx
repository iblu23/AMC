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

const underlineVariants = {
    rest: { scaleX: 0 },
    hover: { scaleX: 1 },
    active: { scaleX: 1 },
};

const navGlassGlowVariants = {
    rest: { opacity: 0 },
    hover: { opacity: 1 },
    active: { opacity: 1 },
};

const navPillGlowBorderVariants = {
    rest: {
        boxShadow: '0 0 0 0 rgba(110, 55, 100, 0), 0 0 0 0 rgba(72, 30, 68, 0)',
    },
    hover: {
        boxShadow: '0 0 12px 2px rgba(110, 55, 100, 0.28), 0 0 24px 5px rgba(72, 30, 68, 0.14)',
    },
    active: {
        boxShadow: '0 0 10px 1px rgba(110, 55, 100, 0.22), 0 0 18px 3px rgba(72, 30, 68, 0.10)',
    },
};

const createPurpleGlassPillStyle = (isActive = false): CSSProperties => ({
    background: isActive
        ? 'linear-gradient(135deg, rgba(255,255,255,0.24) 0%, rgba(var(--beige-orchid-rgb), 0.44) 48%, rgba(var(--beige-plum-rgb), 0.26) 100%)'
        : 'linear-gradient(135deg, rgba(255,255,255,0.14) 0%, rgba(var(--beige-orchid-rgb), 0.26) 48%, rgba(var(--beige-plum-rgb), 0.16) 100%)',
    backdropFilter: 'blur(16px) saturate(1.35)',
    WebkitBackdropFilter: 'blur(16px) saturate(1.35)',
    border: isActive
        ? '1px solid rgba(var(--beige-plum-rgb), 0.30)'
        : '1px solid rgba(var(--beige-plum-rgb), 0.18)',
    boxShadow: isActive
        ? '0 2px 8px rgba(var(--beige-plum-rgb), 0.15), 0 8px 24px rgba(45,32,44,0.10), inset 0 1px 0 rgba(255,255,255,0.34)'
        : '0 1px 3px rgba(var(--beige-plum-rgb), 0.08), 0 6px 18px rgba(45,32,44,0.06), inset 0 1px 0 rgba(255,255,255,0.26)',
});

const createPurpleGlassSubtleStyle = (isActive = false): CSSProperties => ({
    background: isActive
        ? 'linear-gradient(135deg, rgba(255,255,255,0.24) 0%, rgba(var(--beige-orchid-rgb), 0.40) 55%, rgba(var(--beige-plum-rgb), 0.24) 100%)'
        : 'linear-gradient(135deg, rgba(255,255,255,0.16) 0%, rgba(var(--beige-orchid-rgb), 0.24) 55%, rgba(var(--beige-plum-rgb), 0.14) 100%)',
    backdropFilter: 'blur(14px) saturate(1.25)',
    WebkitBackdropFilter: 'blur(14px) saturate(1.25)',
    border: isActive
        ? '1px solid rgba(var(--beige-plum-rgb), 0.28)'
        : '1px solid rgba(var(--beige-plum-rgb), 0.16)',
    boxShadow: isActive
        ? '0 2px 6px rgba(var(--beige-plum-rgb), 0.12), inset 0 1px 0 rgba(255,255,255,0.32)'
        : '0 1px 2px rgba(var(--beige-plum-rgb), 0.07), inset 0 1px 0 rgba(255,255,255,0.24)',
});

const purpleGlassGlowStyle: CSSProperties = {
    background:
        'linear-gradient(135deg, rgba(255,255,255,0.24) 0%, rgba(var(--beige-orchid-rgb), 0.36) 45%, rgba(var(--beige-plum-rgb), 0.26) 100%)',
};

const purpleGlassEdgeStyle: CSSProperties = {
    background:
        'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.38) 28%, rgba(255,255,255,0.48) 50%, rgba(255,255,255,0.38) 72%, transparent 100%)',
};

const purpleDropdownStyle: CSSProperties = {
    background:
        'linear-gradient(135deg, rgba(255,255,255,0.94) 0%, rgba(var(--beige-orchid-rgb), 0.92) 56%, rgba(var(--beige-plum-rgb), 0.18) 100%)',
    border: '1px solid rgba(var(--beige-plum-rgb), 0.20)',
    boxShadow:
        '0 14px 40px rgba(45,32,44,0.10), 0 2px 8px rgba(var(--beige-plum-rgb), 0.10), inset 0 1px 0 rgba(255,255,255,0.36)',
    backdropFilter: 'blur(16px) saturate(1.2)',
    WebkitBackdropFilter: 'blur(16px) saturate(1.2)',
};

type NavSubItem = {
    label: string;
    href: string;
    skipLocalePrefix?: boolean;
};

type NavItem = {
    labelKey: string;
    href: string;
    skipLocalePrefix?: boolean;
    subItems?: NavSubItem[];
};

const LandingHeader = memo(() => {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const scrolled = useOptimizedScroll(20);
    const pathname = usePathname();
    const router = useRouter();
    const { t, i18n } = useTranslation();
    const [langOpen, setLangOpen] = useState(false);
    const [internationalMenuOpen, setInternationalMenuOpen] = useState(false);
    const [mobileInternationalOpen, setMobileInternationalOpen] = useState(false);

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
        setInternationalMenuOpen(false);
        setMobileInternationalOpen(false);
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
        {
            labelKey: 'nav.international',
            href: '/international',
            skipLocalePrefix: true,
            subItems: [
                { label: 'Poland', href: '/poland', skipLocalePrefix: true },
                { label: 'UK', href: '/uk', skipLocalePrefix: true },
                { label: 'Germany', href: '/germany', skipLocalePrefix: true },
                { label: 'USA', href: '/usa', skipLocalePrefix: true },
            ],
        },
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

    const internationalMenuRef = useRef<HTMLDivElement>(null);

    const pathMatchesTarget = useCallback((currentPath: string, targetPath: string) => {
        return currentPath === targetPath || currentPath.startsWith(`${targetPath}/`);
    }, []);

    const isNavItemActive = useCallback(
        (item: NavItem) => {
            const primaryHref = localizeHref(item.href, item.skipLocalePrefix === true);
            if (pathMatchesTarget(normalizedPathname, primaryHref)) {
                return true;
            }

            return (
                item.subItems?.some((subItem) =>
                    pathMatchesTarget(
                        normalizedPathname,
                        localizeHref(subItem.href, subItem.skipLocalePrefix === true)
                    )
                ) ?? false
            );
        },
        [localizeHref, normalizedPathname, pathMatchesTarget]
    );

    useEffect(() => {
        const onOutsideClick = (event: MouseEvent) => {
            if (
                internationalMenuRef.current &&
                !internationalMenuRef.current.contains(event.target as Node)
            ) {
                setInternationalMenuOpen(false);
            }
        };

        document.addEventListener('mousedown', onOutsideClick);
        return () => document.removeEventListener('mousedown', onOutsideClick);
    }, []);

    const handleLanguageChange = async (language: string) => {
        setLangOpen(false);
        setIsMenuOpen(false);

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
            window.history.replaceState(window.history.state, '', newPath);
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
                        className="fixed inset-0 z-40 bg-black/10 backdrop-blur-sm lg:hidden"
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
                <motion.div
                    className="absolute inset-0 pointer-events-none"
                    initial={false}
                    animate={{ opacity: scrolled ? 1 : 0 }}
                    transition={{ duration: 0.6 }}
                >
                    <div className="absolute inset-0 bg-white/80 dark:bg-slate-950/80 backdrop-blur-2xl" />
                    <div className="absolute bottom-0 left-[8%] right-[8%] h-px bg-gradient-to-r from-transparent via-beige-richest/20 to-transparent" />
                </motion.div>

                <div className="relative w-full mx-auto px-3 sm:px-4 lg:px-5 xl:px-6">
                    <div className="relative flex items-center justify-between">
                        {/* ── Left: CTA + Logo ── */}
                        <div className="flex items-center gap-2 xl:gap-3 flex-shrink-0 relative z-50">
                            <div className="hidden lg:block">
                                <TransitionLink to="/konsultacje">
                                    <motion.span
                                        className="relative inline-flex items-center justify-center px-5 xl:px-6 py-2 xl:py-2.5 rounded-full text-[0.6rem] xl:text-[0.64rem] font-medium tracking-[0.2em] uppercase cursor-pointer overflow-hidden group"
                                        style={{
                                            background:
                                                'linear-gradient(135deg, rgba(255,255,255,0.18) 0%, rgba(206,162,119,0.10) 50%, rgba(255,255,255,0.12) 100%)',
                                            backdropFilter: 'blur(16px) saturate(1.4)',
                                            WebkitBackdropFilter: 'blur(16px) saturate(1.4)',
                                            border: '1px solid rgba(206,162,119,0.25)',
                                            boxShadow:
                                                '0 1px 3px rgba(206,162,119,0.08), 0 4px 14px rgba(0,0,0,0.04), inset 0 1px 0 rgba(255,255,255,0.35)',
                                            color: 'var(--beige-ebony-hex, #3d2e2e)',
                                        }}
                                        whileHover={{ scale: 1.03 }}
                                        whileTap={{ scale: 0.97 }}
                                    >
                                        <motion.span
                                            className="absolute inset-0 rounded-full"
                                            style={{
                                                background:
                                                    'linear-gradient(135deg, rgba(255,255,255,0.28) 0%, rgba(206,162,119,0.14) 40%, rgba(255,255,255,0.22) 100%)',
                                            }}
                                            initial={{ opacity: 0 }}
                                            whileHover={{ opacity: 1 }}
                                            transition={{ duration: 0.4, ease: 'easeOut' }}
                                        />
                                        <span
                                            className="absolute inset-x-3 top-0 h-px rounded-full pointer-events-none"
                                            style={{
                                                background:
                                                    'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.55) 30%, rgba(255,255,255,0.6) 50%, rgba(255,255,255,0.55) 70%, transparent 100%)',
                                            }}
                                        />
                                        <span className="relative z-10 transition-colors duration-400 group-hover:text-beige-ebony whitespace-nowrap">
                                            {t('buttons.bookAppointment')}
                                        </span>
                                    </motion.span>
                                </TransitionLink>
                            </div>

                            <TransitionLink to="/" className="flex items-center group">
                                <SharedElement layoutId="brand-mark">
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
                                            sizes="(max-width: 640px) 168px, 224px"
                                            className="object-contain"
                                        />
                                    </motion.span>
                                </SharedElement>
                            </TransitionLink>
                        </div>

                        {/* ── Center: Navigation ── */}
                        <div
                            ref={navBarRef}
                            className="hidden lg:flex flex-1 min-w-0 items-center justify-center mx-1 xl:mx-2 z-40"
                        >
                            <nav
                                ref={desktopNavScroll.navRef}
                                className="desktop-nav-scroll flex items-center gap-0.5 xl:gap-1 overflow-x-auto"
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
                                            variants={navPillGlowBorderVariants}
                                            transition={{
                                                duration: 0.4,
                                                ease: [0.22, 1, 0.36, 1],
                                            }}
                                            onMouseEnter={() => {
                                                if (item.subItems) setInternationalMenuOpen(true);
                                            }}
                                            onMouseLeave={() => {
                                                if (item.subItems) setInternationalMenuOpen(false);
                                            }}
                                        >
                                            {item.subItems ? (
                                                <div
                                                    className="relative"
                                                    ref={internationalMenuRef}
                                                >
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setInternationalMenuOpen(
                                                                (current) => !current
                                                            )
                                                        }
                                                        className="nav-glow-pill group relative inline-flex items-center gap-1.5 rounded-full px-4 xl:px-5 py-2.5 overflow-hidden transition-all duration-500 hover:-translate-y-px"
                                                        style={createPurpleGlassPillStyle(isActive)}
                                                    >
                                                        <motion.span
                                                            className="absolute inset-0 rounded-full"
                                                            style={purpleGlassGlowStyle}
                                                            variants={navGlassGlowVariants}
                                                            transition={{
                                                                duration: 0.35,
                                                                ease: [0.22, 1, 0.36, 1],
                                                            }}
                                                        />
                                                        <span
                                                            className="absolute inset-x-3 top-0 h-px rounded-full pointer-events-none"
                                                            style={purpleGlassEdgeStyle}
                                                        />
                                                        <span
                                                            className={`relative z-10 text-[0.68rem] xl:text-[0.73rem] tracking-[0.22em] uppercase transition-colors duration-500 whitespace-nowrap ${
                                                                isActive
                                                                    ? 'text-beige-ebony font-medium'
                                                                    : 'text-foreground/70 font-light group-hover:text-beige-ebony'
                                                            }`}
                                                        >
                                                            {t(item.labelKey)}
                                                        </span>
                                                        <ChevronDown
                                                            size={12}
                                                            strokeWidth={1.4}
                                                            className={`relative z-10 transition-all duration-300 ${
                                                                internationalMenuOpen
                                                                    ? 'rotate-180 text-beige-plum'
                                                                    : 'text-beige-plum/75 group-hover:text-beige-plum'
                                                            }`}
                                                        />
                                                        <motion.span
                                                            className="absolute bottom-1.5 left-[18%] right-[18%] h-px bg-gradient-to-r from-beige-plum/0 via-beige-plum/65 to-beige-plum/0"
                                                            style={{ originX: 0.5 }}
                                                            variants={underlineVariants}
                                                            transition={{
                                                                duration: 0.35,
                                                                ease: [0.22, 1, 0.36, 1],
                                                            }}
                                                        />
                                                    </button>

                                                    <AnimatePresence>
                                                        {internationalMenuOpen && (
                                                            <motion.div
                                                                initial={{
                                                                    opacity: 0,
                                                                    y: 8,
                                                                    scale: 0.98,
                                                                }}
                                                                animate={{
                                                                    opacity: 1,
                                                                    y: 0,
                                                                    scale: 1,
                                                                }}
                                                                exit={{
                                                                    opacity: 0,
                                                                    y: 8,
                                                                    scale: 0.98,
                                                                }}
                                                                transition={{ duration: 0.24 }}
                                                                className="absolute top-full left-1/2 z-20 min-w-[230px] -translate-x-1/2 pt-2"
                                                            >
                                                                <div
                                                                    className="rounded-2xl border p-2 shadow-xl"
                                                                    style={purpleDropdownStyle}
                                                                >
                                                                    {item.subItems.map(
                                                                        (subItem) => {
                                                                            const localizedHref =
                                                                                localizeHref(
                                                                                    subItem.href,
                                                                                    subItem.skipLocalePrefix ===
                                                                                        true
                                                                                );
                                                                            const isSubItemActive =
                                                                                normalizedPathname ===
                                                                                localizedHref;

                                                                            return (
                                                                                <TransitionLink
                                                                                    key={
                                                                                        subItem.href
                                                                                    }
                                                                                    to={
                                                                                        localizedHref
                                                                                    }
                                                                                    onMouseEnter={() =>
                                                                                        prefetchRoute(
                                                                                            subItem.href,
                                                                                            subItem.skipLocalePrefix ===
                                                                                                true
                                                                                        )
                                                                                    }
                                                                                    className={`block rounded-full px-4 py-2.5 text-center text-[0.66rem] tracking-[0.18em] uppercase transition-all duration-400 hover:-translate-y-px ${
                                                                                        isSubItemActive
                                                                                            ? 'text-beige-ebony font-medium'
                                                                                            : 'text-foreground/75 hover:text-beige-ebony'
                                                                                    }`}
                                                                                    style={createPurpleGlassSubtleStyle(
                                                                                        isSubItemActive
                                                                                    )}
                                                                                >
                                                                                    {subItem.label}
                                                                                </TransitionLink>
                                                                            );
                                                                        }
                                                                    )}
                                                                </div>
                                                            </motion.div>
                                                        )}
                                                    </AnimatePresence>
                                                </div>
                                            ) : (
                                                <TransitionLink
                                                    to={item.href}
                                                    onMouseEnter={() => prefetchRoute(item.href)}
                                                    className="nav-glow-pill group relative block rounded-full px-4 xl:px-5 py-2.5 overflow-hidden transition-all duration-500 hover:-translate-y-px"
                                                    style={createPurpleGlassPillStyle(isActive)}
                                                >
                                                    <motion.span
                                                        className="absolute inset-0 rounded-full"
                                                        style={purpleGlassGlowStyle}
                                                        variants={navGlassGlowVariants}
                                                        transition={{
                                                            duration: 0.35,
                                                            ease: [0.22, 1, 0.36, 1],
                                                        }}
                                                    />
                                                    <span
                                                        className="absolute inset-x-3 top-0 h-px rounded-full pointer-events-none"
                                                        style={purpleGlassEdgeStyle}
                                                    />
                                                    <span
                                                        className={`relative z-10 text-[0.68rem] xl:text-[0.73rem] tracking-[0.22em] uppercase transition-colors duration-500 whitespace-nowrap ${
                                                            isActive
                                                                ? 'text-beige-ebony font-medium'
                                                                : 'text-foreground/70 font-light group-hover:text-beige-ebony'
                                                        }`}
                                                    >
                                                        {t(item.labelKey)}
                                                    </span>
                                                    <motion.span
                                                        className="absolute bottom-1.5 left-[18%] right-[18%] h-px bg-gradient-to-r from-beige-plum/0 via-beige-plum/65 to-beige-plum/0"
                                                        style={{ originX: 0.5 }}
                                                        variants={underlineVariants}
                                                        transition={{
                                                            duration: 0.35,
                                                            ease: [0.22, 1, 0.36, 1],
                                                        }}
                                                    />
                                                </TransitionLink>
                                            )}
                                        </motion.div>
                                    );
                                })}
                            </nav>
                        </div>

                        {/* ── Right: Language + Mobile Menu ── */}
                        <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0 relative z-50">
                            <div className="relative">
                                <motion.button
                                    onClick={() => setLangOpen(!langOpen)}
                                    className="nav-glow-pill group relative flex items-center gap-1.5 rounded-full px-4 py-2.5 overflow-hidden text-foreground/70 transition-all duration-500 hover:-translate-y-px hover:text-beige-ebony"
                                    style={createPurpleGlassPillStyle(langOpen)}
                                    whileHover={{
                                        scale: 1.03,
                                        boxShadow:
                                            '0 0 12px 2px rgba(110, 55, 100, 0.28), 0 0 24px 5px rgba(72, 30, 68, 0.14)',
                                    }}
                                    whileTap={{ scale: 0.97 }}
                                    aria-label={t('language.switcherLabel', {
                                        language: currentLangObj.label,
                                    })}
                                >
                                    <motion.span
                                        className="absolute inset-0 rounded-full"
                                        style={purpleGlassGlowStyle}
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
                                        style={purpleGlassEdgeStyle}
                                    />
                                    <span className="relative z-10 text-[0.68rem] font-light tracking-[0.18em] uppercase">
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
                                            style={purpleDropdownStyle}
                                        >
                                            {availableLanguages.map((lang) => (
                                                <button
                                                    key={lang.code}
                                                    onClick={() => handleLanguageChange(lang.code)}
                                                    className={`mx-2 flex w-[calc(100%-1rem)] items-center gap-3 rounded-full px-4 py-2.5 text-left transition-all duration-300 hover:-translate-y-px ${
                                                        currentLanguage === lang.code
                                                            ? 'text-beige-ebony font-medium'
                                                            : 'text-foreground/70 hover:text-beige-ebony'
                                                    }`}
                                                    style={createPurpleGlassSubtleStyle(
                                                        currentLanguage === lang.code
                                                    )}
                                                >
                                                    <span className="text-base leading-none">
                                                        {lang.flag}
                                                    </span>
                                                    <span className="text-[0.7rem] tracking-[0.1em] font-light uppercase">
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
                                className="lg:hidden p-2.5 text-foreground/60 hover:text-foreground transition-colors duration-500"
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

                <AnimatePresence>
                    {isMenuOpen && (
                        <motion.div
                            initial={{ opacity: 0, y: -8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -8 }}
                            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                            className="lg:hidden absolute top-full left-0 right-0 mx-4 sm:mx-6 mt-2"
                        >
                            <div
                                className="rounded-2xl overflow-hidden"
                                style={{
                                    ...purpleDropdownStyle,
                                    boxShadow:
                                        '0 20px 48px rgba(45,32,44,0.14), 0 6px 18px rgba(var(--beige-plum-rgb), 0.14), inset 0 1px 0 rgba(255,255,255,0.34)',
                                }}
                            >
                                <div className="h-px bg-gradient-to-r from-transparent via-beige-plum/35 to-transparent" />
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
                                                    className={`group block rounded-full px-5 py-3.5 text-[0.7rem] tracking-[0.22em] uppercase transition-all duration-400 hover:-translate-y-px ${
                                                        isActive
                                                            ? 'text-beige-ebony font-medium'
                                                            : 'text-foreground/70 hover:text-beige-ebony font-light'
                                                    }`}
                                                    style={createPurpleGlassPillStyle(isActive)}
                                                >
                                                    <span className="flex items-center gap-3">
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

                                                {item.subItems && (
                                                    <div className="px-6 pb-2">
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                setMobileInternationalOpen(
                                                                    (current) => !current
                                                                )
                                                            }
                                                            className="mt-2 inline-flex items-center gap-2 rounded-full px-4 py-2 text-[0.58rem] uppercase tracking-[0.18em] text-foreground/75 transition-all duration-400 hover:-translate-y-px hover:text-beige-ebony"
                                                            style={createPurpleGlassSubtleStyle(
                                                                mobileInternationalOpen
                                                            )}
                                                        >
                                                            Destinations
                                                            <ChevronDown
                                                                size={10}
                                                                className={`transition-all duration-300 ${
                                                                    mobileInternationalOpen
                                                                        ? 'rotate-180 text-beige-plum'
                                                                        : 'text-beige-plum/70'
                                                                }`}
                                                            />
                                                        </button>

                                                        <AnimatePresence>
                                                            {mobileInternationalOpen && (
                                                                <motion.div
                                                                    initial={{ opacity: 0, y: -4 }}
                                                                    animate={{ opacity: 1, y: 0 }}
                                                                    exit={{ opacity: 0, y: -4 }}
                                                                    transition={{ duration: 0.2 }}
                                                                    className="mt-2 flex flex-col gap-2"
                                                                >
                                                                    {item.subItems.map(
                                                                        (subItem) => {
                                                                            const localizedHref =
                                                                                localizeHref(
                                                                                    subItem.href,
                                                                                    subItem.skipLocalePrefix ===
                                                                                        true
                                                                                );
                                                                            const isSubItemActive =
                                                                                normalizedPathname ===
                                                                                localizedHref;

                                                                            return (
                                                                                <TransitionLink
                                                                                    key={
                                                                                        subItem.href
                                                                                    }
                                                                                    to={
                                                                                        localizedHref
                                                                                    }
                                                                                    className={`rounded-full px-4 py-2 text-[0.62rem] tracking-[0.18em] uppercase text-center transition-all duration-400 hover:-translate-y-px ${
                                                                                        isSubItemActive
                                                                                            ? 'text-beige-ebony font-medium'
                                                                                            : 'text-foreground/75 hover:text-beige-ebony'
                                                                                    }`}
                                                                                    style={createPurpleGlassSubtleStyle(
                                                                                        isSubItemActive
                                                                                    )}
                                                                                >
                                                                                    {subItem.label}
                                                                                </TransitionLink>
                                                                            );
                                                                        }
                                                                    )}
                                                                </motion.div>
                                                            )}
                                                        </AnimatePresence>
                                                    </div>
                                                )}
                                            </motion.div>
                                        );
                                    })}
                                    <motion.div
                                        initial={{ opacity: 0, y: 8 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: 0.45, duration: 0.35 }}
                                        className="mt-4 pt-4 mx-6"
                                    >
                                        <div className="h-px bg-gradient-to-r from-transparent via-foreground/5 to-transparent mb-5" />
                                        <TransitionLink
                                            to="/konsultacje"
                                            className="block w-full py-3.5 rounded-full text-center text-[0.68rem] tracking-[0.22em] uppercase font-medium transition-all duration-500 active:scale-[0.97]"
                                            style={{
                                                background:
                                                    'linear-gradient(135deg, rgba(255,255,255,0.18) 0%, rgba(206,162,119,0.10) 50%, rgba(255,255,255,0.12) 100%)',
                                                backdropFilter: 'blur(16px) saturate(1.4)',
                                                WebkitBackdropFilter: 'blur(16px) saturate(1.4)',
                                                border: '1px solid rgba(206,162,119,0.25)',
                                                boxShadow:
                                                    '0 1px 3px rgba(206,162,119,0.08), 0 4px 14px rgba(0,0,0,0.04), inset 0 1px 0 rgba(255,255,255,0.35)',
                                                color: 'var(--beige-ebony-hex, #3d2e2e)',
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
