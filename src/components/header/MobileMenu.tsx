'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { TransitionLink } from '../TransitionLink';
import type { HeaderLabels, HeaderNavItem } from './types';

const dropdownGlassStyle: CSSProperties = {
    background:
        'linear-gradient(135deg, rgba(255,255,255,0.95) 0%, rgba(var(--beige-orchid-rgb), 0.90) 50%, rgba(var(--beige-plum-rgb), 0.22) 100%)',
    border: '1px solid rgba(var(--beige-plum-rgb), 0.25)',
    boxShadow:
        '0 24px 56px rgba(45,32,44,0.16), 0 8px 20px rgba(var(--beige-plum-rgb), 0.14), inset 0 1px 0 rgba(255,255,255,0.40)',
    backdropFilter: 'blur(24px) saturate(1.3)',
    WebkitBackdropFilter: 'blur(24px) saturate(1.3)',
};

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
        ? '0 4px 20px rgba(var(--beige-plum-rgb), 0.22), inset 0 1px 0 rgba(255,255,255,0.45)'
        : '0 2px 12px rgba(var(--beige-plum-rgb), 0.12), inset 0 1px 0 rgba(255,255,255,0.35)',
});

const ctaStyle: CSSProperties = {
    background:
        'linear-gradient(135deg, rgba(var(--beige-richest-rgb), 0.20) 0%, rgba(var(--beige-orchid-rgb), 0.18) 50%, rgba(var(--beige-richest-rgb), 0.25) 100%)',
    backdropFilter: 'blur(20px) saturate(1.5)',
    WebkitBackdropFilter: 'blur(20px) saturate(1.5)',
    border: '1px solid rgba(var(--beige-richest-rgb), 0.35)',
    boxShadow:
        '0 4px 24px rgba(var(--beige-richest-rgb), 0.15), inset 0 1px 0 rgba(255,255,255,0.45)',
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

export default function MobileMenu({ id, labels, isActive, onClose }: MobileMenuProps) {
    const panelRef = useRef<HTMLDivElement>(null);
    useFocusTrap(true, panelRef, onClose);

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
                    <div
                        className="h-px"
                        style={{
                            background:
                                'linear-gradient(90deg, transparent 0%, rgba(var(--beige-plum-rgb), 0.40) 50%, transparent 100%)',
                        }}
                    />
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
                                    <TransitionLink
                                        to={item.href}
                                        skipLocalePrefix={item.skipLocalePrefix === true}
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
                                    </TransitionLink>
                                </motion.div>
                            );
                        })}
                        <motion.div
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.35, duration: 0.3 }}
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
                                to={labels.ctaHref}
                                className="block w-full py-4 rounded-full text-center text-[0.84rem] tracking-[0.22em] uppercase font-black transition-transform duration-300 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2"
                                style={{
                                    ...ctaStyle,
                                    ...landingHeaderNavTypographyStyle,
                                }}
                            >
                                {labels.ctaLabel}
                            </TransitionLink>
                        </motion.div>
                    </nav>
                </div>
            </motion.div>
        </AnimatePresence>
    );
}
