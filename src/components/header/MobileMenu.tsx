'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import Link from 'next/link';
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

interface MobileMenuProps {
    id: string;
    labels: HeaderLabels;
    localePrefix: string;
    isActive: (item: HeaderNavItem) => boolean;
    onClose: () => void;
    onReady?: () => void;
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
}: MobileMenuProps) {
    const panelRef = useRef<HTMLDivElement>(null);
    useFocusTrap(true, panelRef, onClose);

    useEffect(() => {
        onReady?.();
    }, [onReady]);

    const localizeHref = (href: string, skipLocalePrefix = false) =>
        skipLocalePrefix ? href : `${localePrefix}${href}`;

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
                                        href={localizeHref(
                                            item.href,
                                            item.skipLocalePrefix === true
                                        )}
                                        prefetch={true}
                                        aria-current={active ? 'page' : undefined}
                                        className={`group block rounded-full px-6 py-4 text-[0.84rem] tracking-[0.22em] uppercase transition-transform duration-300 hover:-translate-y-px focus-visible:-translate-y-px focus-visible:outline-none focus-visible:ring-2 ${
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
                                        <span
                                            data-testid="landing-header-mobile-nav-label"
                                            className="flex items-center gap-3"
                                        >
                                            {active && (
                                                <span
                                                    aria-hidden="true"
                                                    className="w-5 h-px bg-beige-plum/65"
                                                />
                                            )}
                                            {item.label}
                                        </span>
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
                                href={localizeHref(labels.ctaHref)}
                                prefetch={true}
                                className="block w-full py-4 rounded-full text-center text-[0.84rem] tracking-[0.22em] uppercase font-black transition-transform duration-300 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2"
                                style={{
                                    ...ctaStyle,
                                    ...landingHeaderNavTypographyStyle,
                                }}
                            >
                                {labels.ctaLabel}
                            </Link>
                        </motion.div>
                    </nav>
                </div>
            </motion.div>
        </AnimatePresence>
    );
}
