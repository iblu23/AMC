'use client';

/**
 * CategoryCardHeader
 *
 * The self-describing entry point for a price-list category. Applies a
 * strict typographic hierarchy:
 *
 *   1. Title          — focal point, Josefin Sans 700.
 *   2. Subtitle       — descriptive context (resolved via the metadata
 *                       fallback chain in `categoryMetadata.ts`).
 *   3. Demoted meta   — small-cap, low-contrast counts + status.
 *
 * Affordance/feedback contract:
 *   • Hover          → subtle wash + chevron colour lift.
 *   • Focus-visible  → prominent plum ring, ignored on mouse.
 *   • Active/pressed → chevron rotates 90°, indicator dot warms.
 *
 * Pure presentational — receives `expanded` + `onToggle` from the
 * surrounding state machine in `CategoryList`.
 */

import { memo } from 'react';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { ChevronRight } from 'lucide-react';
import { color, typography } from './tokens';

export interface CategoryCardHeaderProps {
    title: string;
    subtitle?: string | null;
    iconUrl?: string;
    procedureCount: number;
    expanded: boolean;
    onToggle: () => void;
    /** Pre-translated "procedures" label for the count. */
    procedureCountLabel: string;
    /** Pre-translated status text (e.g. "Section open" / "Tap to expand"). */
    statusLabel: string;
    fontFamilyDisplay: string;
    showDecorativeLines?: boolean;
}

function CategoryCardHeaderImpl({
    title,
    subtitle,
    iconUrl,
    procedureCount,
    expanded,
    onToggle,
    procedureCountLabel,
    statusLabel,
    fontFamilyDisplay,
    showDecorativeLines = true,
}: CategoryCardHeaderProps) {
    return (
        <button
            type="button"
            onClick={onToggle}
            aria-expanded={expanded}
            data-testid="category-card-header"
            data-expanded={expanded}
            className="group/catheader relative w-full cursor-pointer rounded-lg px-4 py-4 text-left transition-[background,box-shadow] duration-300 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-[#775262]/30 hover:bg-[rgba(174,145,157,0.06)] sm:px-6 sm:py-5 lg:px-8 lg:py-6"
            style={{ minHeight: 64 }}
        >
            <div className="flex items-start gap-3 sm:gap-4">
                {/* Icon */}
                {iconUrl && (
                    <div
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform duration-300 ease-out group-hover/catheader:-translate-y-0.5 sm:h-12 sm:w-12 sm:rounded-2xl"
                        style={{
                            background:
                                'linear-gradient(145deg,rgba(255,255,255,0.9) 0%,rgba(240,232,223,0.85) 100%)',
                            border: '1px solid rgba(174,145,157,0.3)',
                            boxShadow:
                                '0 2px 8px rgba(63,33,46,0.08), inset 0 1px 0 rgba(255,255,255,0.8)',
                        }}
                        aria-hidden
                    >
                        <Image
                            src={iconUrl}
                            alt=""
                            width={28}
                            height={28}
                            className="h-5 w-5 object-contain sm:h-6 sm:w-6"
                        />
                    </div>
                )}

                {/* Chevron */}
                <motion.div
                    animate={{ rotate: expanded ? 90 : 0 }}
                    transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                    className="mt-1 shrink-0"
                    aria-hidden
                >
                    <ChevronRight
                        className="h-4 w-4 sm:h-5 sm:w-5"
                        style={{
                            color: expanded ? color.plumDeep : color.plumSoft,
                            transition: 'color 200ms cubic-bezier(0.22,0.61,0.36,1)',
                        }}
                    />
                </motion.div>

                {/* Title + subtitle + demoted meta */}
                <div className="min-w-0 flex-1">
                    <h3
                        className="font-bold leading-tight tracking-tight"
                        style={{
                            fontFamily: fontFamilyDisplay,
                            fontSize: 'clamp(1.05rem, 2.4vw, 1.5rem)',
                            color: color.textHeading,
                            letterSpacing: '-0.015em',
                        }}
                    >
                        {title}
                    </h3>

                    {subtitle ? (
                        <p
                            className="mt-1 leading-snug"
                            style={{
                                fontFamily: fontFamilyDisplay,
                                fontSize: 'clamp(0.8125rem, 1.3vw, 0.9375rem)',
                                fontWeight: 400,
                                color: color.textSecondary,
                                letterSpacing: '0.005em',
                            }}
                            data-testid="category-card-subtitle"
                        >
                            {subtitle}
                        </p>
                    ) : null}

                    {/* Demoted, secondary metadata — small caps, low contrast. */}
                    <div
                        className="mt-2 flex flex-wrap items-center gap-1.5"
                        style={{
                            fontSize: '10px',
                            fontWeight: 600,
                            letterSpacing: '0.12em',
                            textTransform: 'uppercase',
                            color: color.textMuted,
                            fontFamily: fontFamilyDisplay,
                        }}
                    >
                        <span
                            style={{
                                fontVariantNumeric: 'tabular-nums',
                                fontFamily: typography.fontFamily.mono,
                            }}
                        >
                            {procedureCount}
                        </span>
                        <span>{procedureCountLabel}</span>
                        <span aria-hidden>·</span>
                        <span>{statusLabel}</span>
                    </div>
                </div>

                {/* Decorative spacer + indicator dot */}
                {showDecorativeLines && (
                    <div
                        className="hidden h-px shrink-0 self-center sm:block sm:w-10 lg:w-20"
                        style={{
                            background:
                                'linear-gradient(90deg,rgba(119,82,98,0.25) 0%,rgba(174,145,157,0.0) 100%)',
                        }}
                        aria-hidden
                    />
                )}
                <div
                    className="shrink-0 self-center transition-all duration-300"
                    style={{
                        width: expanded ? 10 : 8,
                        height: expanded ? 10 : 8,
                        borderRadius: 9999,
                        background: expanded ? color.plumDeep : color.plumSoft,
                        boxShadow: expanded
                            ? '0 0 0 4px rgba(119,82,98,0.12)'
                            : '0 0 0 3px rgba(174,145,157,0.10)',
                    }}
                    aria-hidden
                />
            </div>
        </button>
    );
}

export const CategoryCardHeader = memo(CategoryCardHeaderImpl);
CategoryCardHeader.displayName = 'CategoryCardHeader';

export default CategoryCardHeader;
