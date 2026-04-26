'use client';

import {
    useState,
    useEffect,
    useRef,
    useCallback,
    useMemo,
    memo,
    useTransition,
    type CSSProperties,
    type ComponentType,
} from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { usePathname, useRouter } from 'next/navigation';
import { useOptimizedScroll } from '../../hooks/useOptimizedScroll';
import { TransitionLink } from '../TransitionLink';
import type { HeaderLabels, HeaderNavItem } from './types';

interface MobileMenuModuleProps {
    id: string;
    labels: HeaderLabels;
    localePrefix: string;
    isActive: (item: HeaderNavItem) => boolean;
    onClose: () => void;
}

/* Mobile menu is only needed on tap — load on demand. Keeps framer-motion
   out of the header critical chunk. */
const MobileMenu = dynamic(
    () => import('./MobileMenu') as Promise<{ default: ComponentType<MobileMenuModuleProps> }>,
    {
        ssr: false,
        loading: () => null,
    }
);

const logo = '/Napis.svg';

const landingHeaderNavTypographyStyle: CSSProperties = {
    fontFamily: 'var(--font-body, sans-serif)',
    fontKerning: 'none',
    fontVariantLigatures: 'none',
    fontSynthesis: 'none',
    textRendering: 'geometricPrecision',
};

/* Glass pill — preserved verbatim from DESIGN.md tokens */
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

const navPillGlowStyle: CSSProperties = {
    background:
        'linear-gradient(135deg, rgba(255,255,255,0.32) 0%, rgba(var(--beige-orchid-rgb), 0.45) 40%, rgba(var(--beige-plum-rgb), 0.32) 100%)',
};

const navEdgeShimmerStyle: CSSProperties = {
    background:
        'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.50) 25%, rgba(255,255,255,0.65) 50%, rgba(255,255,255,0.50) 75%, transparent 100%)',
};

const ctaStyle: CSSProperties = {
    background:
        'linear-gradient(135deg, rgba(var(--beige-richest-rgb), 0.20) 0%, rgba(var(--beige-orchid-rgb), 0.18) 50%, rgba(var(--beige-richest-rgb), 0.25) 100%)',
    backdropFilter: 'blur(20px) saturate(1.5)',
    WebkitBackdropFilter: 'blur(20px) saturate(1.5)',
    border: '1px solid rgba(var(--beige-richest-rgb), 0.35)',
    boxShadow:
        '0 4px 24px rgba(var(--beige-richest-rgb), 0.15), 0 1px 4px rgba(var(--beige-richest-rgb), 0.10), inset 0 1px 0 rgba(255,255,255,0.45)',
};

const ctaGlowStyle: CSSProperties = {
    background:
        'linear-gradient(135deg, rgba(255,255,255,0.35) 0%, rgba(var(--beige-richest-rgb), 0.22) 40%, rgba(255,255,255,0.30) 100%)',
};

const dropdownGlassStyle: CSSProperties = {
    background:
        'linear-gradient(135deg, rgba(255,255,255,0.95) 0%, rgba(var(--beige-orchid-rgb), 0.90) 50%, rgba(var(--beige-plum-rgb), 0.22) 100%)',
    border: '1px solid rgba(var(--beige-plum-rgb), 0.25)',
    boxShadow:
        '0 16px 48px rgba(45,32,44,0.14), 0 4px 12px rgba(var(--beige-plum-rgb), 0.12), inset 0 1px 0 rgba(255,255,255,0.45)',
    backdropFilter: 'blur(24px) saturate(1.3)',
    WebkitBackdropFilter: 'blur(24px) saturate(1.3)',
};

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

/* Inline SVG icons — avoids lucide-react barrel (~6kB gz). */
const IconMenu = ({ className = '' }: { className?: string }) => (
    <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true"
    >
        <line x1="3" y1="6" x2="21" y2="6" />
        <line x1="3" y1="12" x2="21" y2="12" />
        <line x1="3" y1="18" x2="21" y2="18" />
    </svg>
);

const IconChevronDown = ({ className = '' }: { className?: string }) => (
    <svg
        width="10"
        height="10"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true"
    >
        <polyline points="6 9 12 15 18 9" />
    </svg>
);

const SUPPORTED_LOCALES = ['pl', 'en', 'de'] as const;
type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];

interface LandingHeaderClientProps {
    labels: HeaderLabels;
}

const LandingHeaderClient = memo(({ labels }: LandingHeaderClientProps) => {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [langOpen, setLangOpen] = useState(false);
    const scrolled = useOptimizedScroll(20);
    const pathname = usePathname();
    const router = useRouter();
    const [, startNavigationTransition] = useTransition();
    const langButtonRef = useRef<HTMLButtonElement>(null);
    const langMenuRef = useRef<HTMLDivElement>(null);

    /* Debounced + deduped hover prefetch.
       Original fired one prefetch per hover, saturating the middleware. */
    const prefetchedRef = useRef<Set<string>>(new Set());
    const prefetchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const normalizedPathname = pathname || '/';
    const pathSegments = normalizedPathname.split('/').filter(Boolean);
    const localePrefix = SUPPORTED_LOCALES.includes(pathSegments[0] as SupportedLocale)
        ? `/${pathSegments[0]}`
        : '';
    const currentLanguage: SupportedLocale = SUPPORTED_LOCALES.includes(
        pathSegments[0] as SupportedLocale
    )
        ? (pathSegments[0] as SupportedLocale)
        : 'pl';
    const currentLangObj =
        labels.languages.find((l) => l.code === currentLanguage) ?? labels.languages[0];

    const localizeHref = useCallback(
        (href: string, skipLocalePrefix = false) =>
            skipLocalePrefix ? href : `${localePrefix}${href}`,
        [localePrefix]
    );

    const isNavItemActive = useCallback(
        (item: HeaderNavItem) => {
            const primaryHref = localizeHref(item.href, item.skipLocalePrefix === true);
            return (
                normalizedPathname === primaryHref ||
                normalizedPathname.startsWith(`${primaryHref}/`)
            );
        },
        [localizeHref, normalizedPathname]
    );

    const getLocalizedPath = useCallback(
        (language: SupportedLocale) => {
            const currentPath = pathname || '/';
            let barePath = currentPath;

            for (const loc of SUPPORTED_LOCALES) {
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
            return `/${language}${normalizedPath}`;
        },
        [pathname]
    );

    const prefetchRoute = useCallback(
        (href: string, skipLocalePrefix = false) => {
            const targetPath = skipLocalePrefix ? href : `${localePrefix || '/pl'}${href}`;
            if (prefetchedRef.current.has(targetPath)) return;
            if (prefetchTimerRef.current) clearTimeout(prefetchTimerRef.current);
            prefetchTimerRef.current = setTimeout(() => {
                if (prefetchedRef.current.has(targetPath)) return;
                prefetchedRef.current.add(targetPath);
                router.prefetch(targetPath);
            }, 120);
        },
        [router, localePrefix]
    );

    const prefetchLocalizedPath = useCallback(
        (language: SupportedLocale) => {
            const targetPath = getLocalizedPath(language);
            if (prefetchedRef.current.has(targetPath)) return;
            prefetchedRef.current.add(targetPath);
            router.prefetch(targetPath);
        },
        [getLocalizedPath, router]
    );

    useEffect(() => {
        if (!langOpen || typeof window === 'undefined') return;

        const warmLocaleTargets = () => {
            for (const locale of SUPPORTED_LOCALES) {
                if (locale !== currentLanguage) {
                    prefetchLocalizedPath(locale);
                }
            }
        };

        const win = window as Window & {
            requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
            cancelIdleCallback?: (id: number) => void;
        };

        if (typeof win.requestIdleCallback === 'function') {
            const idleId = win.requestIdleCallback(warmLocaleTargets, { timeout: 500 });
            return () => win.cancelIdleCallback?.(idleId);
        }

        const timerId = window.setTimeout(warmLocaleTargets, 0);
        return () => window.clearTimeout(timerId);
    }, [currentLanguage, langOpen, prefetchLocalizedPath]);

    /* Close menus on route change. */
    useEffect(() => {
        setIsMenuOpen(false);
        setLangOpen(false);
    }, [pathname]);

    /* Close language dropdown on outside click / Escape. */
    useEffect(() => {
        if (!langOpen) return;
        const onClick = (e: MouseEvent) => {
            const target = e.target as Node;
            if (
                !langMenuRef.current?.contains(target) &&
                !langButtonRef.current?.contains(target)
            ) {
                setLangOpen(false);
            }
        };
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setLangOpen(false);
                langButtonRef.current?.focus();
            }
        };
        document.addEventListener('mousedown', onClick);
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('mousedown', onClick);
            document.removeEventListener('keydown', onKey);
        };
    }, [langOpen]);

    const handleLanguageChange = useCallback(
        (language: SupportedLocale) => {
            setLangOpen(false);
            setIsMenuOpen(false);
            if (language === currentLanguage) return;

            const currentScrollY = typeof window !== 'undefined' ? window.scrollY : 0;
            const newPath = getLocalizedPath(language);
            if (typeof window !== 'undefined' && window.location.pathname !== newPath) {
                prefetchLocalizedPath(language);
                startNavigationTransition(() => {
                    router.replace(newPath, { scroll: false });
                    requestAnimationFrame(() => {
                        window.scrollTo({ top: currentScrollY, behavior: 'auto' });
                    });
                });
            }
        },
        [
            currentLanguage,
            getLocalizedPath,
            prefetchLocalizedPath,
            router,
            startNavigationTransition,
        ]
    );

    const localizedCtaHref = useMemo(
        () => `${localePrefix || '/pl'}${labels.ctaHref}`,
        [localePrefix, labels.ctaHref]
    );

    const mobileMenuId = 'landing-header-mobile-menu';
    const langMenuId = 'landing-header-lang-menu';

    return (
        <>
            {/* Backdrop for mobile menu — pure CSS, no framer-motion */}
            <div
                aria-hidden={!isMenuOpen}
                onClick={() => setIsMenuOpen(false)}
                className={`fixed inset-0 z-40 bg-black/10 backdrop-blur-sm xl:hidden transition-opacity duration-300 ${
                    isMenuOpen
                        ? 'opacity-100 pointer-events-auto'
                        : 'opacity-0 pointer-events-none'
                }`}
            />

            <header
                data-surface="landing-header"
                data-scrolled={scrolled ? 'true' : 'false'}
                className="fixed top-0 left-0 right-0 z-50 py-[0.9rem] sm:py-[1.1rem] lg:py-[1.4rem]"
                style={{ contain: 'layout style' }}
            >
                {/* Scroll backdrop — opacity-only transition to preserve layout */}
                <div
                    aria-hidden="true"
                    className={`absolute inset-0 pointer-events-none transition-opacity duration-500 ${
                        scrolled ? 'opacity-100' : 'opacity-0'
                    }`}
                >
                    <div
                        className="absolute inset-0 backdrop-blur-2xl"
                        style={{
                            background:
                                'linear-gradient(180deg, rgba(255,255,255,0.88) 0%, rgba(var(--beige-cashmere-rgb), 0.75) 60%, rgba(var(--beige-iris-rgb), 0.65) 100%)',
                        }}
                    />
                    <div
                        className="absolute bottom-0 left-[6%] right-[6%] h-px"
                        style={{
                            background:
                                'linear-gradient(90deg, transparent 0%, rgba(var(--beige-richest-rgb), 0.25) 25%, rgba(var(--beige-plum-rgb), 0.30) 50%, rgba(var(--beige-richest-rgb), 0.25) 75%, transparent 100%)',
                        }}
                    />
                </div>

                <div className="relative w-full mx-auto px-3 sm:px-4 lg:px-5 xl:px-6">
                    <div className="relative flex items-center justify-between xl:justify-center min-h-[48px]">
                        {/* Left: Logo — fixed dimensions, scale on scroll via transform only */}
                        <div className="flex items-center flex-shrink-0 relative z-50 xl:absolute xl:left-0">
                            <TransitionLink
                                to="/"
                                aria-label={labels.a11y.logoLink}
                                className="flex items-center group transition-transform duration-500 hover:scale-[1.03]"
                            >
                                <span
                                    className="relative block origin-left transition-transform duration-500 ease-out"
                                    style={{
                                        transform: scrolled ? 'scale(0.82)' : 'scale(1)',
                                    }}
                                >
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                        src={logo}
                                        alt="Art Medical Center"
                                        width={224}
                                        height={56}
                                        fetchPriority="high"
                                        loading="eager"
                                        decoding="sync"
                                        className="h-11 sm:h-14 w-auto object-contain"
                                    />
                                </span>
                            </TransitionLink>
                        </div>

                        {/* Center: Desktop nav — pure CSS animations */}
                        <nav
                            aria-label={labels.a11y.primaryNav}
                            className="hidden xl:flex items-center justify-center gap-1 xl:gap-1 2xl:gap-2 z-40"
                        >
                            {labels.navItems.map((item) => {
                                const isActive = isNavItemActive(item);
                                return (
                                    <div
                                        key={item.href}
                                        className="relative rounded-full"
                                        data-state={isActive ? 'active' : 'rest'}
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
                                            onFocus={() =>
                                                prefetchRoute(
                                                    item.href,
                                                    item.skipLocalePrefix === true
                                                )
                                            }
                                            aria-current={isActive ? 'page' : undefined}
                                            className="nav-glow-pill group relative block rounded-full px-5 xl:px-6 2xl:px-7 py-3 xl:py-3.5 overflow-hidden transition-transform duration-500 hover:-translate-y-px focus-visible:-translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                                            style={createNavPillStyle(isActive)}
                                        >
                                            {/* Hover/Active glow — CSS opacity */}
                                            <span
                                                aria-hidden="true"
                                                className={`absolute inset-0 rounded-full transition-opacity duration-300 ${
                                                    isActive
                                                        ? 'opacity-100'
                                                        : 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'
                                                }`}
                                                style={navPillGlowStyle}
                                            />
                                            {/* Top shimmer */}
                                            <span
                                                aria-hidden="true"
                                                className="absolute inset-x-3 top-0 h-px rounded-full pointer-events-none"
                                                style={navEdgeShimmerStyle}
                                            />
                                            {/* Label — min-width reserves space for longest locale */}
                                            <span
                                                data-testid="landing-header-nav-label"
                                                className={`relative z-10 inline-block text-center min-w-[7ch] text-[0.84rem] xl:text-[0.89rem] tracking-[0.22em] uppercase transition-[font-weight,color] duration-300 whitespace-nowrap ${
                                                    isActive
                                                        ? 'font-black'
                                                        : 'font-bold group-hover:font-black group-focus-visible:font-black'
                                                }`}
                                                style={{
                                                    ...landingHeaderNavTypographyStyle,
                                                    color: '#0a0a0a',
                                                }}
                                            >
                                                {item.label}
                                            </span>
                                            {/* Underline accent */}
                                            <span
                                                aria-hidden="true"
                                                className={`absolute bottom-1.5 left-[18%] right-[18%] h-px origin-center transition-transform duration-300 ease-out ${
                                                    isActive
                                                        ? 'scale-x-100'
                                                        : 'scale-x-0 group-hover:scale-x-100 group-focus-visible:scale-x-100'
                                                }`}
                                                style={{
                                                    background:
                                                        'linear-gradient(90deg, rgba(var(--beige-plum-rgb), 0) 0%, rgba(var(--beige-plum-rgb), 0.70) 50%, rgba(var(--beige-plum-rgb), 0) 100%)',
                                                }}
                                            />
                                        </TransitionLink>
                                    </div>
                                );
                            })}

                            {/* CTA — champagne gold pill */}
                            <div className="ml-2 xl:ml-4 2xl:ml-5">
                                <Link
                                    href={localizedCtaHref}
                                    className="relative inline-flex items-center justify-center px-6 xl:px-8 2xl:px-10 py-3 xl:py-3.5 rounded-full overflow-hidden group transition-transform duration-300 hover:scale-[1.04] active:scale-[0.97] focus-visible:scale-[1.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                                    style={ctaStyle}
                                    onMouseEnter={() => prefetchRoute(labels.ctaHref)}
                                    onFocus={() => prefetchRoute(labels.ctaHref)}
                                >
                                    <span
                                        aria-hidden="true"
                                        className="absolute inset-0 rounded-full opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-400"
                                        style={ctaGlowStyle}
                                    />
                                    <span
                                        aria-hidden="true"
                                        className="absolute inset-x-3 top-0 h-px rounded-full pointer-events-none"
                                        style={{
                                            background:
                                                'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.60) 30%, rgba(255,255,255,0.70) 50%, rgba(255,255,255,0.60) 70%, transparent 100%)',
                                        }}
                                    />
                                    <span
                                        data-testid="landing-header-cta-label"
                                        className="relative z-10 text-[0.84rem] xl:text-[0.89rem] font-black tracking-[0.22em] uppercase whitespace-nowrap"
                                        style={{
                                            ...landingHeaderNavTypographyStyle,
                                            color: '#0a0a0a',
                                        }}
                                    >
                                        {labels.ctaLabel}
                                    </span>
                                </Link>
                            </div>
                        </nav>

                        {/* Right: Language + Mobile trigger */}
                        <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0 relative z-50 xl:absolute xl:right-0">
                            <div className="relative">
                                <button
                                    ref={langButtonRef}
                                    type="button"
                                    onClick={() => setLangOpen((v) => !v)}
                                    className="nav-glow-pill group relative flex items-center gap-1.5 rounded-full px-4 py-2.5 overflow-hidden transition-transform duration-500 hover:-translate-y-px hover:scale-[1.03] active:scale-[0.97] focus-visible:-translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                                    style={createNavPillStyle(langOpen)}
                                    aria-haspopup="menu"
                                    aria-expanded={langOpen}
                                    aria-controls={langMenuId}
                                    aria-label={`${labels.a11y.switcher} ${currentLangObj.label}`.trim()}
                                >
                                    <span
                                        aria-hidden="true"
                                        className={`absolute inset-0 rounded-full transition-opacity duration-300 ${
                                            langOpen
                                                ? 'opacity-100'
                                                : 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'
                                        }`}
                                        style={navPillGlowStyle}
                                    />
                                    <span
                                        aria-hidden="true"
                                        className="absolute inset-x-3 top-0 h-px rounded-full pointer-events-none"
                                        style={navEdgeShimmerStyle}
                                    />
                                    <span
                                        className="relative z-10 text-[0.7rem] font-light tracking-[0.18em] uppercase text-beige-ebony/75"
                                        style={landingHeaderNavTypographyStyle}
                                    >
                                        {currentLangObj.code}
                                    </span>
                                    <IconChevronDown
                                        className={`relative z-10 transition-transform duration-400 ${
                                            langOpen
                                                ? 'rotate-180 text-beige-plum'
                                                : 'text-beige-plum/70 group-hover:text-beige-plum'
                                        }`}
                                    />
                                </button>

                                <div
                                    id={langMenuId}
                                    ref={langMenuRef}
                                    role="menu"
                                    aria-hidden={!langOpen}
                                    className={`absolute top-full right-0 mt-3 w-40 rounded-xl overflow-hidden py-2 origin-top-right transition-[opacity,transform] duration-250 ease-out ${
                                        langOpen
                                            ? 'opacity-100 scale-100 translate-y-0 pointer-events-auto'
                                            : 'opacity-0 scale-[0.96] translate-y-2 pointer-events-none'
                                    }`}
                                    style={dropdownGlassStyle}
                                >
                                    {labels.languages.map((lang) => {
                                        const isActive = currentLanguage === lang.code;
                                        return (
                                            <button
                                                key={lang.code}
                                                role="menuitem"
                                                type="button"
                                                onClick={() => handleLanguageChange(lang.code)}
                                                onMouseEnter={() => prefetchLocalizedPath(lang.code)}
                                                onFocus={() => prefetchLocalizedPath(lang.code)}
                                                className={`mx-2 flex w-[calc(100%-1rem)] items-center gap-3 rounded-full px-4 py-2.5 text-left transition-transform duration-200 hover:-translate-y-px focus-visible:outline-none focus-visible:ring-2 ${
                                                    isActive
                                                        ? 'text-beige-ebony font-medium'
                                                        : 'text-beige-ebony/70 hover:text-beige-ebony'
                                                }`}
                                                style={createDropdownItemStyle(isActive)}
                                                tabIndex={langOpen ? 0 : -1}
                                            >
                                                <span
                                                    className="text-base leading-none"
                                                    aria-hidden="true"
                                                >
                                                    {lang.flag}
                                                </span>
                                                <span
                                                    className="text-[0.7rem] tracking-[0.1em] font-light uppercase"
                                                    style={landingHeaderNavTypographyStyle}
                                                >
                                                    {lang.label}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={() => setIsMenuOpen((v) => !v)}
                                className="xl:hidden p-2.5 text-beige-ebony/60 hover:text-beige-ebony transition-[color,transform] duration-300 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2"
                                aria-label={isMenuOpen ? labels.a11y.closeMenu : labels.a11y.openMenu}
                                aria-expanded={isMenuOpen}
                                aria-controls={mobileMenuId}
                            >
                                {isMenuOpen ? (
                                    <svg
                                        width="20"
                                        height="20"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="1.5"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        aria-hidden="true"
                                    >
                                        <line x1="18" y1="6" x2="6" y2="18" />
                                        <line x1="6" y1="6" x2="18" y2="18" />
                                    </svg>
                                ) : (
                                    <IconMenu />
                                )}
                            </button>
                        </div>
                    </div>
                </div>

                {/* Mobile menu — dynamically loaded, only rendered when open */}
                {isMenuOpen && (
                    <MobileMenu
                        id={mobileMenuId}
                        labels={labels}
                        localePrefix={localePrefix}
                        isActive={isNavItemActive}
                        onClose={() => setIsMenuOpen(false)}
                    />
                )}
            </header>
        </>
    );
});

LandingHeaderClient.displayName = 'LandingHeaderClient';

export default LandingHeaderClient;
