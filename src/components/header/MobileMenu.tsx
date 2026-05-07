'use client';

import { useCallback, useEffect, useRef, type CSSProperties } from 'react';
import Link, { useLinkStatus } from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import type { HeaderLabels, HeaderNavItem } from './types';

const dropdownGlassStyle: CSSProperties = {
    background: 'rgba(255, 255, 255, 0.94)',
    border: '1px solid rgba(var(--beige-plum-rgb), 0.25)',
    backdropFilter: 'blur(8px)',
    WebkitBackdropFilter: 'blur(8px)',
};

const createNavPillStyle = (isActive = false): CSSProperties => ({
    background: isActive ? 'rgba(255, 255, 255, 0.68)' : 'rgba(255, 255, 255, 0.48)',
    backdropFilter: 'blur(8px)',
    WebkitBackdropFilter: 'blur(8px)',
    border: isActive
        ? '1.5px solid rgba(var(--beige-plum-rgb), 0.55)'
        : '1.5px solid rgba(var(--beige-plum-rgb), 0.38)',
});

const ctaStyle: CSSProperties = {
    background: 'rgba(var(--beige-richest-rgb), 0.24)',
    backdropFilter: 'blur(8px)',
    WebkitBackdropFilter: 'blur(8px)',
    border: '1px solid rgba(var(--beige-richest-rgb), 0.35)',
};

const mobileMenuDividerStyle: CSSProperties = {
    background: 'rgba(var(--beige-plum-rgb), 0.32)',
};

const mobileMenuCtaDividerStyle: CSSProperties = {
    background: 'rgba(var(--beige-richest-rgb), 0.22)',
};

const landingHeaderNavTypographyStyle: CSSProperties = {
    fontFamily: 'var(--font-body, sans-serif)',
    fontKerning: 'none',
    fontVariantLigatures: 'none',
    fontSynthesis: 'none',
    textRendering: 'geometricPrecision',
};

/* Pending shimmer — drives the in-flight nav indicator on mobile, mirrored from
   the desktop pill. Reuses `@keyframes shimmer` defined inline in
   src/app/layout.tsx (CRITICAL_ABOVE_FOLD_CSS), so no new CSS is bundled. */
const mobileNavPendingShimmerGradient: CSSProperties = {
    background:
        'linear-gradient(90deg, rgba(var(--beige-plum-rgb),0) 0%, rgba(var(--beige-plum-rgb),0.78) 50%, rgba(var(--beige-plum-rgb),0) 100%)',
};

interface MobileMenuProps {
    id: string;
    labels: HeaderLabels;
    localePrefix: string;
    isActive: (item: HeaderNavItem) => boolean;
    onClose: () => void;
    onReady?: () => void;
    /**
     * Optional — fires the moment a nav/CTA Link begins navigation. Lets the
     * parent header set its optimistic active-pill state in <16ms, mirroring
     * desktop. Mobile menu also closes instantly via `onClose`, so this is
     * primarily relevant when the user re-opens the menu mid-navigation or
     * rotates to a desktop viewport before the new RSC payload commits.
     */
    onNavigate?: (href: string) => void;
}

/**
 * Renders the mobile nav item label with active marker + pending shimmer.
 * Must be a descendant of `<Link>` so `useLinkStatus()` resolves to the parent
 * Link's pending state.
 */
function MobileNavItemContent({ label, active }: { label: string; active: boolean }) {
    const { pending } = useLinkStatus();
    const reveal = active || pending;
    return (
        <span
            data-testid="landing-header-mobile-nav-label"
            className="relative flex items-center gap-3"
        >
            {reveal && <span aria-hidden="true" className="w-5 h-px bg-beige-plum/65" />}
            {label}
            {/* Pending progress shimmer — only paints while the segment cache fetch is in flight. */}
            <span
                aria-hidden="true"
                data-pending={pending ? 'true' : undefined}
                className={`absolute -bottom-1.5 left-2 right-2 h-[2px] rounded-full overflow-hidden pointer-events-none transition-opacity duration-150 ${
                    pending ? 'opacity-100' : 'opacity-0'
                }`}
            >
                <span
                    className="absolute inset-0 -translate-x-full motion-reduce:animate-none"
                    style={{
                        ...mobileNavPendingShimmerGradient,
                        animation: pending ? 'shimmer 1.1s linear infinite' : 'none',
                    }}
                />
            </span>
        </span>
    );
}

/**
 * CTA label + pending shimmer for the mobile menu CTA. Same useLinkStatus
 * treatment as MobileNavItemContent for consistency.
 */
function MobileCtaContent({ label }: { label: string }) {
    const { pending } = useLinkStatus();
    return (
        <span data-testid="landing-header-mobile-cta-label" className="relative inline-block">
            {label}
            <span
                aria-hidden="true"
                data-pending={pending ? 'true' : undefined}
                className={`absolute -bottom-2 left-[12%] right-[12%] h-[2px] rounded-full overflow-hidden pointer-events-none transition-opacity duration-150 ${
                    pending ? 'opacity-100' : 'opacity-0'
                }`}
            >
                <span
                    className="absolute inset-0 -translate-x-full motion-reduce:animate-none"
                    style={{
                        ...mobileNavPendingShimmerGradient,
                        animation: pending ? 'shimmer 1.1s linear infinite' : 'none',
                    }}
                />
            </span>
        </span>
    );
}

/* Simple focus trap — cycles Tab within the panel, restores focus on close. */
function useFocusTrap(
    active: boolean,
    ref: React.RefObject<HTMLElement | null>,
    onEscape: () => void
) {
    useEffect(() => {
        if (!active) return;
        const previouslyFocused = document.activeElement as HTMLElement | null;
        const node = ref.current;
        if (!node) return;

        const focusables = () =>
            Array.from(
                node.querySelectorAll<HTMLElement>(
                    'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
                )
            );

        focusables()[0]?.focus();

        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                e.preventDefault();
                onEscape();
                return;
            }
            if (e.key !== 'Tab') return;
            const items = focusables();
            if (items.length === 0) return;
            const first = items[0];
            const last = items[items.length - 1];
            if (e.shiftKey && document.activeElement === first) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first.focus();
            }
        };

        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('keydown', onKey);
            previouslyFocused?.focus?.();
        };
    }, [active, ref, onEscape]);
}

export default function MobileMenu({
    id,
    labels,
    localePrefix,
    isActive,
    onClose,
    onReady,
    onNavigate,
}: MobileMenuProps) {
    const panelRef = useRef<HTMLDivElement>(null);
    useFocusTrap(true, panelRef, onClose);

    useEffect(() => {
        onReady?.();
    }, [onReady]);

    const localizeHref = useCallback(
        (href: string, skipLocalePrefix = false) =>
            skipLocalePrefix ? href : `${localePrefix}${href}`,
        [localePrefix]
    );

    /**
     * Combined nav handler — closes the menu instantly + propagates the
     * optimistic active href to the parent header. Fires on Next 16's Link
     * `onNavigate` callback (synchronously on click, before the new RSC payload
     * arrives), so the menu disappears the moment the user taps. Combined with
     * the route's `loading.tsx` skeleton, this eliminates the perceived freeze
     * between tap and the new page becoming visible.
     */
    const handleItemNavigate = useCallback(
        (href: string) => {
            onClose();
            onNavigate?.(href);
        },
        [onClose, onNavigate]
    );

    const ctaHref = localizeHref(labels.ctaHref);
    const handleCtaNavigate = useCallback(() => {
        onClose();
        onNavigate?.(ctaHref);
    }, [onClose, onNavigate, ctaHref]);

    return (
        <AnimatePresence>
            <motion.div
                id={id}
                ref={panelRef}
                role="dialog"
                aria-modal="true"
                aria-label={labels.a11y.primaryNav}
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className="xl:hidden absolute top-full left-0 right-0 mx-4 sm:mx-6 mt-2"
            >
                <div className="rounded-2xl overflow-hidden" style={dropdownGlassStyle}>
                    <div className="h-px" style={mobileMenuDividerStyle} />
                    <nav className="flex flex-col py-6 px-2" aria-label={labels.a11y.primaryNav}>
                        {labels.navItems.map((item, i) => {
                            const active = isActive(item);
                            const href = localizeHref(item.href, item.skipLocalePrefix === true);
                            return (
                                <motion.div
                                    key={item.href}
                                    initial={{ opacity: 0, x: -12 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{
                                        delay: 0.04 + i * 0.035,
                                        duration: 0.3,
                                        ease: [0.22, 1, 0.36, 1],
                                    }}
                                >
                                    <Link
                                        href={href}
                                        prefetch={true}
                                        onNavigate={() => handleItemNavigate(href)}
                                        aria-current={active ? 'page' : undefined}
                                        className={`group block rounded-full px-6 py-4 text-[0.84rem] tracking-[0.22em] uppercase transition-transform duration-300 hover:-translate-y-px active:scale-[0.98] focus-visible:-translate-y-px focus-visible:outline-none focus-visible:ring-2 ${
                                            active
                                                ? 'font-black'
                                                : 'font-bold hover:font-black focus-visible:font-black'
                                        }`}
                                        style={{
                                            ...createNavPillStyle(active),
                                            ...landingHeaderNavTypographyStyle,
                                            color: '#0a0a0a',
                                        }}
                                    >
                                        <MobileNavItemContent label={item.label} active={active} />
                                    </Link>
                                </motion.div>
                            );
                        })}
                        <motion.div
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.35, duration: 0.3 }}
                            className="mt-4 pt-4 mx-6"
                        >
                            <div className="h-px mb-5" style={mobileMenuCtaDividerStyle} />
                            <Link
                                href={ctaHref}
                                prefetch={true}
                                onNavigate={handleCtaNavigate}
                                className="block w-full py-4 rounded-full text-center text-[0.84rem] tracking-[0.22em] uppercase font-black transition-transform duration-300 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2"
                                style={{
                                    ...ctaStyle,
                                    ...landingHeaderNavTypographyStyle,
                                }}
                            >
                                <MobileCtaContent label={labels.ctaLabel} />
                            </Link>
                        </motion.div>
                    </nav>
                </div>
            </motion.div>
        </AnimatePresence>
    );
}
