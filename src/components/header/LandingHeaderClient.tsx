'use client';

import React, {
    useState,
    useEffect,
    useRef,
    useCallback,
    useMemo,
    type CSSProperties,
    type ComponentType,
} from 'react';
import Link, { useLinkStatus } from 'next/link';
import dynamic from 'next/dynamic';
import { usePathname, useRouter } from 'next/navigation';
import { useOptimizedScroll } from '../../hooks/useOptimizedScroll';
import type { HeaderLabels, HeaderLanguage, HeaderNavItem } from './types';

interface MobileMenuModuleProps {
    id: string;
    labels: HeaderLabels;
    localePrefix: string;
    isActive: (item: HeaderNavItem) => boolean;
    onClose: () => void;
    onReady?: () => void;
    /* Optional — see MobileMenuProps in ./MobileMenu for full semantics. */
    onNavigate?: (href: string) => void;
}

const mobileMenuFallbackStyle: CSSProperties = {
    background: 'rgba(255, 255, 255, 0.94)',
    border: '1px solid rgba(var(--beige-plum-rgb), 0.25)',
};

const MobileMenuFallback = ({ labels }: { labels: HeaderLabels }) => (
    <div className="xl:hidden absolute top-full left-0 right-0 mx-4 sm:mx-6 mt-2">
        <div className="rounded-2xl overflow-hidden px-2 py-6" style={mobileMenuFallbackStyle}>
            <div className="space-y-3" aria-hidden="true">
                {labels.navItems.map((item, index) => (
                    <div
                        key={item.href}
                        className="h-[52px] rounded-full bg-white/50"
                        style={{
                            opacity: Math.max(0.32, 0.62 - index * 0.04),
                        }}
                    />
                ))}
                <div className="mx-6 pt-4">
                    <div className="h-px mb-5 bg-beige-richest/20" />
                    <div className="h-[52px] rounded-full bg-white/45" />
                </div>
            </div>
            <span className="sr-only">Loading navigation menu</span>
        </div>
    </div>
);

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
    background: isActive ? 'rgba(255, 255, 255, 0.68)' : 'rgba(255, 255, 255, 0.48)',
    backdropFilter: 'blur(8px)',
    WebkitBackdropFilter: 'blur(8px)',
    border: isActive
        ? '1.5px solid rgba(var(--beige-plum-rgb), 0.55)'
        : '1.5px solid rgba(var(--beige-plum-rgb), 0.38)',
});

const navPillGlowStyle: CSSProperties = {
    background: 'rgba(var(--beige-orchid-rgb), 0.32)',
};

const navEdgeShimmerStyle: CSSProperties = {
    background: 'rgba(255, 255, 255, 0.48)',
};

const ctaStyle: CSSProperties = {
    background: 'rgba(var(--beige-richest-rgb), 0.24)',
    backdropFilter: 'blur(8px)',
    WebkitBackdropFilter: 'blur(8px)',
    border: '1px solid rgba(var(--beige-richest-rgb), 0.35)',
};

const ctaGlowStyle: CSSProperties = {
    background: 'rgba(255, 255, 255, 0.28)',
};

/* contain:layout breaks sticky on mobile — only applied via xl: inline override below */
const headerContainStyleDesktop: CSSProperties = {};

const scrolledBackdropStyle: CSSProperties = {
    background: 'rgba(255, 255, 255, 0.86)',
};

const scrolledDividerStyle: CSSProperties = {
    background: 'rgba(var(--beige-richest-rgb), 0.32)',
};

const ctaTopShimmerStyle: CSSProperties = {
    background: 'rgba(255, 255, 255, 0.5)',
};

const navUnderlineStyle: CSSProperties = {
    background: 'rgba(var(--beige-plum-rgb), 0.6)',
};

/* Pending shimmer — drives the in-flight nav indicator. Reuses the
   `@keyframes shimmer` defined inline in src/app/layout.tsx (CRITICAL_ABOVE_FOLD_CSS),
   so no new CSS bundle is shipped for this feature. */
const navPendingShimmerGradient: CSSProperties = {
    background:
        'linear-gradient(90deg, rgba(var(--beige-plum-rgb),0) 0%, rgba(var(--beige-plum-rgb),0.78) 50%, rgba(var(--beige-plum-rgb),0) 100%)',
};

const headerNavLabelStyle: CSSProperties = {
    ...landingHeaderNavTypographyStyle,
    color: '#0a0a0a',
};

const dropdownGlassStyle: CSSProperties = {
    background: 'rgba(255, 255, 255, 0.94)',
    border: '1px solid rgba(var(--beige-plum-rgb), 0.25)',
    backdropFilter: 'blur(8px)',
    WebkitBackdropFilter: 'blur(8px)',
};

const createDropdownItemStyle = (isActive = false): CSSProperties => ({
    background: isActive ? 'rgba(var(--beige-orchid-rgb), 0.36)' : 'rgba(255, 255, 255, 0.36)',
    border: isActive
        ? '1px solid rgba(var(--beige-plum-rgb), 0.30)'
        : '1px solid rgba(var(--beige-plum-rgb), 0.15)',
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

const MOBILE_MENU_ID = 'landing-header-mobile-menu';
const LANG_MENU_ID = 'landing-header-lang-menu';

interface LandingHeaderClientProps {
    labels: HeaderLabels;
}

type DesktopNavItem = HeaderNavItem & {
    localizedHref: string;
    isActive: boolean;
    pillStyle: CSSProperties;
};

type LanguageMenuItem = HeaderLanguage & {
    localizedHref: string;
    isActive: boolean;
    itemStyle: CSSProperties;
};

interface DesktopNavLinkProps {
    item: DesktopNavItem;
    onNavigate: (href: string) => void;
}

/**
 * Inner component rendered as a Link child so it can call `useLinkStatus`.
 * `useLinkStatus` returns `{ pending: true }` from the moment `<Link>` starts a
 * navigation until the new RSC payload commits — even when the click was
 * triggered programmatically. We use it to drive a subtle shimmer underline
 * that gives users < 16ms confirmation that their click registered.
 */
function NavPillContent({
    item,
    showAsActive,
}: {
    item: DesktopNavItem;
    showAsActive: boolean;
}) {
    const { pending } = useLinkStatus();
    const reveal = showAsActive || pending;

    return (
        <>
            <span
                aria-hidden="true"
                className={`absolute inset-0 rounded-full transition-opacity duration-300 ${
                    reveal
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
                data-testid="landing-header-nav-label"
                className={`relative z-10 inline-block text-center min-w-[7ch] text-[0.84rem] xl:text-[0.89rem] tracking-[0.22em] uppercase transition-colors duration-300 whitespace-nowrap ${
                    reveal
                        ? 'font-black'
                        : 'font-bold group-hover:font-black group-focus-visible:font-black'
                }`}
                style={headerNavLabelStyle}
            >
                {item.label}
            </span>
            <span
                aria-hidden="true"
                className={`absolute bottom-1.5 left-[18%] right-[18%] h-px origin-center transition-transform duration-300 ease-out ${
                    reveal
                        ? 'scale-x-100'
                        : 'scale-x-0 group-hover:scale-x-100 group-focus-visible:scale-x-100'
                }`}
                style={navUnderlineStyle}
            />
            {/* Pending progress shimmer — only paints while the segment cache fetch is in flight.
                Layered above the underline so it remains visible regardless of active state. */}
            <span
                aria-hidden="true"
                data-pending={pending ? 'true' : undefined}
                className={`absolute bottom-0 left-[10%] right-[10%] h-[2px] rounded-full overflow-hidden pointer-events-none transition-opacity duration-150 ${
                    pending ? 'opacity-100' : 'opacity-0'
                }`}
            >
                <span
                    className="absolute inset-0 -translate-x-full motion-reduce:animate-none"
                    style={{
                        ...navPendingShimmerGradient,
                        animation: pending ? 'shimmer 1.1s linear infinite' : 'none',
                    }}
                />
            </span>
        </>
    );
}

/**
 * Inner CTA layout — extracted so it can call `useLinkStatus` for the same
 * pending shimmer treatment as the nav pills.
 */
function CtaPillContent({ labelText }: { labelText: string }) {
    const { pending } = useLinkStatus();
    return (
        <>
            <span
                aria-hidden="true"
                className={`absolute inset-0 rounded-full transition-opacity duration-400 ${
                    pending
                        ? 'opacity-100'
                        : 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'
                }`}
                style={ctaGlowStyle}
            />
            <span
                aria-hidden="true"
                className="absolute inset-x-3 top-0 h-px rounded-full pointer-events-none"
                style={ctaTopShimmerStyle}
            />
            <span
                data-testid="landing-header-cta-label"
                className="relative z-10 text-[0.84rem] xl:text-[0.89rem] font-black tracking-[0.22em] uppercase whitespace-nowrap"
                style={headerNavLabelStyle}
            >
                {labelText}
            </span>
            <span
                aria-hidden="true"
                data-pending={pending ? 'true' : undefined}
                className={`absolute bottom-0 left-[12%] right-[12%] h-[2px] rounded-full overflow-hidden pointer-events-none transition-opacity duration-150 ${
                    pending ? 'opacity-100' : 'opacity-0'
                }`}
            >
                <span
                    className="absolute inset-0 -translate-x-full motion-reduce:animate-none"
                    style={{
                        ...navPendingShimmerGradient,
                        animation: pending ? 'shimmer 1.1s linear infinite' : 'none',
                    }}
                />
            </span>
        </>
    );
}

const DesktopNavLink = React.memo(function DesktopNavLink({
    item,
    onNavigate,
}: DesktopNavLinkProps) {
    const handleNavigate = useCallback(() => {
        onNavigate(item.localizedHref);
    }, [item.localizedHref, onNavigate]);

    return (
        <div className="relative rounded-full" data-state={item.isActive ? 'active' : 'rest'}>
            <Link
                href={item.localizedHref}
                prefetch={true}
                onNavigate={handleNavigate}
                aria-current={item.isActive ? 'page' : undefined}
                className="nav-glow-pill group relative block rounded-full px-5 xl:px-6 2xl:px-7 py-3 xl:py-3.5 overflow-hidden transition-transform duration-500 hover:-translate-y-px focus-visible:-translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                style={item.pillStyle}
            >
                <NavPillContent item={item} showAsActive={item.isActive} />
            </Link>
        </div>
    );
});

interface LanguageMenuButtonProps {
    item: LanguageMenuItem;
    langOpen: boolean;
    onSelect: () => void;
}

const LanguageMenuButton = React.memo(function LanguageMenuButton({
    item,
    langOpen,
    onSelect,
}: LanguageMenuButtonProps) {
    return (
        <Link
            href={item.localizedHref}
            replace
            scroll={false}
            prefetch={true}
            role="menuitem"
            onClick={onSelect}
            className={`mx-2 flex w-[calc(100%-1rem)] items-center gap-3 rounded-full px-4 py-2.5 text-left transition-transform duration-200 hover:-translate-y-px focus-visible:outline-none focus-visible:ring-2 ${
                item.isActive
                    ? 'text-beige-ebony font-medium'
                    : 'text-beige-ebony/70 hover:text-beige-ebony'
            }`}
            style={item.itemStyle}
            tabIndex={langOpen ? 0 : -1}
        >
            <span className="text-base leading-none" aria-hidden="true">
                {item.flag}
            </span>
            <span
                className="text-[0.7rem] tracking-[0.1em] font-light uppercase"
                style={landingHeaderNavTypographyStyle}
            >
                {item.label}
            </span>
        </Link>
    );
});

const LandingHeaderClient = React.memo(({ labels }: LandingHeaderClientProps) => {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [langOpen, setLangOpen] = useState(false);
    const [mobileMenuReady, setMobileMenuReady] = useState(false);
    /**
     * Optimistic active-pill href.
     *
     * Set the moment Next's <Link> begins a navigation (`onNavigate`), so the
     * clicked pill snaps to its active visual state in < 16ms — before the new
     * pathname commits. Cleared on real `pathname` change so back/forward and
     * programmatic navigations stay in sync.
     */
    const [optimisticHref, setOptimisticHref] = useState<string | null>(null);
    const scrolled = useOptimizedScroll(20);
    const pathname = usePathname();
    const router = useRouter();
    const langButtonRef = useRef<HTMLButtonElement>(null);
    const langMenuRef = useRef<HTMLDivElement>(null);

    const normalizedPathname = useMemo(() => pathname || '/', [pathname]);
    const pathSegments = useMemo(
        () => normalizedPathname.split('/').filter(Boolean),
        [normalizedPathname]
    );
    const localePrefix = useMemo(
        () =>
            SUPPORTED_LOCALES.includes(pathSegments[0] as SupportedLocale)
                ? `/${pathSegments[0]}`
                : '',
        [pathSegments]
    );
    const currentLanguage: SupportedLocale = useMemo(
        () =>
            SUPPORTED_LOCALES.includes(pathSegments[0] as SupportedLocale)
                ? (pathSegments[0] as SupportedLocale)
                : 'pl',
        [pathSegments]
    );
    const currentLangObj = useMemo(
        () => labels.languages.find((l) => l.code === currentLanguage) ?? labels.languages[0],
        [currentLanguage, labels.languages]
    );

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

    const desktopNavItems = useMemo<DesktopNavItem[]>(
        () =>
            labels.navItems.map((item) => {
                const localizedHref = localizeHref(item.href, item.skipLocalePrefix === true);
                const realActive =
                    normalizedPathname === localizedHref ||
                    normalizedPathname.startsWith(`${localizedHref}/`);
                /* Optimistic match — promote the just-clicked pill to the
                   active visual state until the route commits. */
                const isActive = realActive || optimisticHref === localizedHref;

                return {
                    ...item,
                    localizedHref,
                    isActive,
                    pillStyle: createNavPillStyle(isActive),
                };
            }),
        [labels.navItems, localizeHref, normalizedPathname, optimisticHref]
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

    const languageMenuItems = useMemo<LanguageMenuItem[]>(
        () =>
            labels.languages.map((language) => {
                const isActive = currentLanguage === language.code;
                return {
                    ...language,
                    localizedHref: getLocalizedPath(language.code),
                    isActive,
                    itemStyle: createDropdownItemStyle(isActive),
                };
            }),
        [currentLanguage, getLocalizedPath, labels.languages]
    );

    /* Close menus on route change. */
    useEffect(() => {
        setIsMenuOpen((current) => (current ? false : current));
        setLangOpen((current) => (current ? false : current));
        /* Real pathname caught up — drop the optimistic hint. */
        setOptimisticHref((current) => (current === null ? current : null));
    }, [pathname]);

    /**
     * Idle route warmup — pre-fetches every desktop nav target + CTA via
     * `router.prefetch()`. Next.js Link only auto-prefetches links that are
     * intersection-visible; the mobile menu items are off-screen until the
     * panel opens, so this guarantees they hit the segment cache the moment
     * the user has a chance to tap them. Honours Save-Data / 2g networks.
     */
    useEffect(() => {
        if (typeof window === 'undefined') return;
        const win = window as Window & {
            requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
            cancelIdleCallback?: (id: number) => void;
        };
        type NetworkInformation = {
            saveData?: boolean;
            effectiveType?: string;
        };
        const connection = (navigator as Navigator & { connection?: NetworkInformation })
            .connection;
        const constrained = Boolean(
            connection?.saveData ||
                connection?.effectiveType === '2g' ||
                connection?.effectiveType === 'slow-2g'
        );
        if (constrained) return;

        const targets = new Set<string>();
        for (const item of desktopNavItems) {
            targets.add(item.localizedHref);
        }
        targets.add(`${localePrefix || '/pl'}${labels.ctaHref}`);

        let idleId: number | undefined;
        let timeoutId: number | undefined;

        const runWarmup = () => {
            for (const href of targets) {
                try {
                    router.prefetch(href);
                } catch {
                    /* router.prefetch is best-effort — ignore failures */
                }
            }
        };

        if (typeof win.requestIdleCallback === 'function') {
            idleId = win.requestIdleCallback(runWarmup, { timeout: 2400 });
        } else {
            timeoutId = window.setTimeout(runWarmup, 1600);
        }

        return () => {
            if (typeof idleId === 'number' && typeof win.cancelIdleCallback === 'function') {
                win.cancelIdleCallback(idleId);
            }
            if (typeof timeoutId === 'number') {
                window.clearTimeout(timeoutId);
            }
        };
    }, [desktopNavItems, labels.ctaHref, localePrefix, router]);

    const handleNavOptimistic = useCallback((href: string) => {
        setOptimisticHref((current) => (current === href ? current : href));
    }, []);

    const localizedCtaHrefRef = useRef('');
    /* Keeps the CTA optimistic handler stable while still pointing at the
       latest localized URL — avoids re-mounting the CTA Link on locale change. */
    const handleCtaNavigate = useCallback(() => {
        if (localizedCtaHrefRef.current) {
            handleNavOptimistic(localizedCtaHrefRef.current);
        }
    }, [handleNavOptimistic]);

    /* Close language dropdown on outside click / Escape. */
    useEffect(() => {
        if (!langOpen) return;
        const onClick = (e: MouseEvent) => {
            const target = e.target as Node;
            if (
                !langMenuRef.current?.contains(target) &&
                !langButtonRef.current?.contains(target)
            ) {
                setLangOpen((current) => (current ? false : current));
            }
        };
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setLangOpen((current) => (current ? false : current));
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

    const handleLanguageSelect = useCallback(() => {
        setLangOpen((current) => (current ? false : current));
        setIsMenuOpen((current) => (current ? false : current));
    }, []);

    const localizedCtaHref = useMemo(
        () => `${localePrefix || '/pl'}${labels.ctaHref}`,
        [localePrefix, labels.ctaHref]
    );

    /* Keep the ref in sync without forcing a re-render. */
    useEffect(() => {
        localizedCtaHrefRef.current = localizedCtaHref;
    }, [localizedCtaHref]);

    const localizedLogoHref = useMemo(() => localizeHref('/'), [localizeHref]);
    const logoScaleStyle = useMemo<CSSProperties>(
        () => ({
            transform: scrolled ? 'scale(0.82)' : 'scale(1)',
        }),
        [scrolled]
    );
    const languageButtonStyle = useMemo(() => createNavPillStyle(langOpen), [langOpen]);
    const languageButtonLabel = useMemo(
        () => `${labels.a11y.switcher} ${currentLangObj.label}`.trim(),
        [currentLangObj.label, labels.a11y.switcher]
    );

    const handleBackdropClick = useCallback(() => {
        setIsMenuOpen((current) => (current ? false : current));
    }, []);

    const handleToggleLanguageMenu = useCallback(() => {
        setLangOpen((current) => !current);
    }, []);

    const handleToggleMobileMenu = useCallback(() => {
        setIsMenuOpen((current) => !current);
    }, []);

    const handleCloseMobileMenu = useCallback(() => {
        setIsMenuOpen((current) => (current ? false : current));
    }, []);

    const handleMobileMenuReady = useCallback(() => {
        setMobileMenuReady(true);
    }, []);

    return (
        <>
            {/* Backdrop for mobile menu — pure CSS, no framer-motion */}
            <div
                aria-hidden={!isMenuOpen}
                onClick={handleBackdropClick}
                className={`fixed inset-0 z-40 bg-black/10 xl:hidden transition-opacity duration-300 ${
                    isMenuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
                }`}
            />

            <header
                data-surface="landing-header"
                data-scrolled={scrolled ? 'true' : 'false'}
                className="sticky top-0 left-0 right-0 z-50 py-[0.9rem] sm:py-[1.1rem] lg:py-[1.4rem] xl:fixed"
                style={headerContainStyleDesktop}
            >
                {/* Scroll backdrop — opacity-only transition to preserve layout */}
                <div
                    aria-hidden="true"
                    className={`absolute inset-0 pointer-events-none transition-opacity duration-500 ${
                        scrolled ? 'opacity-100' : 'opacity-0'
                    }`}
                >
                    <div className="absolute inset-0" style={scrolledBackdropStyle} />
                    <div
                        className="absolute bottom-0 left-[6%] right-[6%] h-px"
                        style={scrolledDividerStyle}
                    />
                </div>

                <div className="relative w-full mx-auto px-3 sm:px-4 lg:px-5 xl:px-6">
                    <div className="relative flex items-center justify-between xl:justify-center min-h-[48px]">
                        {/* Left: Logo — fixed dimensions, scale on scroll via transform only */}
                        <div className="flex items-center flex-shrink-0 relative z-50 xl:absolute xl:left-0">
                            <Link
                                href={localizedLogoHref}
                                prefetch={true}
                                aria-label={labels.a11y.logoLink}
                                className="flex items-center group transition-transform duration-500 hover:scale-[1.03]"
                            >
                                <span
                                    className="relative block origin-left transition-transform duration-500 ease-out"
                                    style={logoScaleStyle}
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
                            </Link>
                        </div>

                        {/* Center: Desktop nav — pure CSS animations */}
                        <nav
                            aria-label={labels.a11y.primaryNav}
                            className="hidden xl:flex items-center justify-center gap-1 xl:gap-1 2xl:gap-2 z-40"
                        >
                            {desktopNavItems.map((item) => (
                                <DesktopNavLink
                                    key={item.href}
                                    item={item}
                                    onNavigate={handleNavOptimistic}
                                />
                            ))}

                            {/* CTA — champagne gold pill */}
                            <div className="ml-2 xl:ml-4 2xl:ml-5">
                                <Link
                                    href={localizedCtaHref}
                                    prefetch={true}
                                    onNavigate={handleCtaNavigate}
                                    className="relative inline-flex items-center justify-center px-6 xl:px-8 2xl:px-10 py-3 xl:py-3.5 rounded-full overflow-hidden group transition-transform duration-300 hover:scale-[1.04] active:scale-[0.97] focus-visible:scale-[1.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                                    style={ctaStyle}
                                >
                                    <CtaPillContent labelText={labels.ctaLabel} />
                                </Link>
                            </div>
                        </nav>

                        {/* Right: Language + Mobile trigger */}
                        <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0 relative z-50 xl:absolute xl:right-0">
                            <div className="relative">
                                <button
                                    ref={langButtonRef}
                                    type="button"
                                    onClick={handleToggleLanguageMenu}
                                    className="nav-glow-pill group relative flex items-center gap-1.5 rounded-full px-4 py-2.5 overflow-hidden transition-transform duration-500 hover:-translate-y-px hover:scale-[1.03] active:scale-[0.97] focus-visible:-translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                                    style={languageButtonStyle}
                                    aria-haspopup="menu"
                                    aria-expanded={langOpen}
                                    aria-controls={LANG_MENU_ID}
                                    aria-label={languageButtonLabel}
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
                                    id={LANG_MENU_ID}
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
                                    {languageMenuItems.map((item) => (
                                        <LanguageMenuButton
                                            key={item.code}
                                            item={item}
                                            langOpen={langOpen}
                                            onSelect={handleLanguageSelect}
                                        />
                                    ))}
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={handleToggleMobileMenu}
                                className="xl:hidden p-2.5 text-beige-ebony/60 hover:text-beige-ebony transition-[color,transform] duration-300 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2"
                                aria-label={
                                    isMenuOpen ? labels.a11y.closeMenu : labels.a11y.openMenu
                                }
                                aria-expanded={isMenuOpen}
                                aria-controls={MOBILE_MENU_ID}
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
                    <>
                        {!mobileMenuReady && <MobileMenuFallback labels={labels} />}
                        <MobileMenu
                            id={MOBILE_MENU_ID}
                            labels={labels}
                            localePrefix={localePrefix}
                            isActive={isNavItemActive}
                            onClose={handleCloseMobileMenu}
                            onReady={handleMobileMenuReady}
                            onNavigate={handleNavOptimistic}
                        />
                    </>
                )}
            </header>
        </>
    );
});

LandingHeaderClient.displayName = 'LandingHeaderClient';

export default LandingHeaderClient;
