'use client';

import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { color, shadow, radius, typography, transition } from './tokens';

/* ── Props ────────────────────────────────────────────────────────── */

interface FilterInfoCardProps {
    icon: ReactNode;
    label: string;
    value: string;
    detail: string;
    isActive?: boolean;
    onClick?: () => void;
}

/* ── Component ────────────────────────────────────────────────────── */

export default function FilterInfoCard({
    icon,
    label,
    value,
    detail,
    isActive = false,
    onClick,
}: FilterInfoCardProps) {
    const interactive = typeof onClick === 'function';

    const cardStyle: React.CSSProperties = {
        background: isActive ? color.activeCardBg : color.cardSurface,
        border: `1px solid ${isActive ? color.activeCardBorder : color.cardBorder}`,
        boxShadow: isActive ? shadow.cardActive : shadow.card,
        borderRadius: radius.xl,
        transition: transition.normal,
        cursor: interactive ? 'pointer' : 'default',
    };

    const content = (
        <>
            <div className="flex items-start justify-between gap-2.5 min-[390px]:gap-3">
                <div className="min-w-0">
                    <span
                        className="block"
                        style={{
                            ...typography.cardLabel,
                            fontFamily: typography.fontFamily.body,
                            color: color.textLabel,
                        }}
                    >
                        {label}
                    </span>
                    <span
                        className="mt-2 block min-w-0"
                        style={{
                            ...typography.cardValue,
                            fontFamily: typography.fontFamily.mono,
                            color: color.textHeading,
                        }}
                    >
                        {value}
                    </span>
                    <span
                        className="mt-2 block"
                        style={{
                            ...typography.cardDetail,
                            fontFamily: typography.fontFamily.body,
                            color: color.textBody,
                        }}
                    >
                        {detail}
                    </span>
                </div>
                <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl min-[390px]:h-10 min-[390px]:w-10"
                    style={{
                        background: isActive ? color.activePillBg : color.pillBg,
                        border: `1px solid ${isActive ? color.activePillBorder : color.pillBorder}`,
                        color: color.plumDeep,
                        transition: transition.fast,
                    }}
                >
                    {icon}
                </div>
            </div>

            {/* Active indicator bar */}
            {isActive && (
                <motion.div
                    layoutId="filter-active-bar"
                    className="absolute bottom-0 left-3 right-3 h-[2px] rounded-full"
                    style={{
                        background:
                            'linear-gradient(90deg,transparent 0%,rgba(119,82,98,0.5) 30%,rgba(119,82,98,0.5) 70%,transparent 100%)',
                    }}
                    transition={transition.spring}
                />
            )}
        </>
    );

    if (interactive) {
        return (
            <motion.button
                type="button"
                onClick={onClick}
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.98 }}
                transition={transition.spring}
                className="relative min-w-0 overflow-hidden px-3.5 py-3.5 min-[390px]:px-4 min-[390px]:py-4 sm:px-[1.125rem] text-left outline-none focus-visible:ring-2 focus-visible:ring-[rgba(119,82,98,0.30)]"
                style={cardStyle}
                role="group"
                aria-label={`${label}: ${value}. ${detail}`}
                aria-pressed={isActive}
            >
                {content}
            </motion.button>
        );
    }

    return (
        <div
            className="relative min-w-0 overflow-hidden px-3.5 py-3.5 min-[390px]:px-4 min-[390px]:py-4 sm:px-[1.125rem]"
            role="group"
            aria-label={`${label}: ${value}. ${detail}`}
            style={cardStyle}
        >
            {content}
        </div>
    );
}
