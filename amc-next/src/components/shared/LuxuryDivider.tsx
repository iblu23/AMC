'use client';

import { motion } from 'framer-motion';

/**
 * LuxuryDivider — Elegant ornamental header decoration
 *
 * Thin, symmetrical lines with centered geometric motifs.
 * Inspired by high-end spa / private clinic / luxury hotel branding.
 * Uses theme line-color tokens for seamless integration.
 *
 * Variants:
 *  - diamond    : centered diamond with flanking hairlines (default)
 *  - ellipse    : soft oval lens with tapered wings
 *  - crescents  : mirrored crescent arcs framing a dot
 *  - minimal    : single hairline with centered dot
 *  - flourish   : gentle S-curves meeting at a lozenge
 */

type DividerVariant = 'diamond' | 'ellipse' | 'crescents' | 'minimal' | 'flourish';

interface LuxuryDividerProps {
    variant?: DividerVariant;
    /** Total width in px (SVG viewBox scales) */
    width?: number;
    /** Delay before entrance animation */
    delay?: number;
    className?: string;
    /** Use champagne/gold accent instead of theme line colors */
    champagne?: boolean;
}

export const LuxuryDivider = ({
    variant = 'diamond',
    width = 240,
    delay = 0.2,
    className = '',
    champagne = false,
}: LuxuryDividerProps) => {
    const stroke1 = champagne
        ? 'var(--beige-deep-hex, #a97a4c)'
        : 'var(--line-color-1-hex, currentColor)';
    const stroke2 = champagne
        ? 'var(--beige-richest-hex, #cea277)'
        : 'var(--line-color-2-hex, currentColor)';

    const svgContent = getSvgContent(variant, stroke1, stroke2);

    return (
        <motion.div
            className={`mx-auto flex items-center justify-center ${className}`}
            style={{ width, maxWidth: '90%' }}
            initial={{ opacity: 0, scaleX: 0 }}
            whileInView={{ opacity: 1, scaleX: 1 }}
            viewport={{ once: true }}
            transition={{
                duration: 1,
                delay,
                ease: [0.22, 1, 0.36, 1],
            }}
        >
            <svg
                viewBox="0 0 240 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="w-full h-auto"
                preserveAspectRatio="xMidYMid meet"
                aria-hidden="true"
            >
                <defs>
                    <linearGradient id={`lux-fade-l-${variant}`} x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor={stroke1} stopOpacity="0" />
                        <stop offset="40%" stopColor={stroke1} stopOpacity="0.6" />
                        <stop offset="100%" stopColor={stroke1} stopOpacity="1" />
                    </linearGradient>
                    <linearGradient id={`lux-fade-r-${variant}`} x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor={stroke2} stopOpacity="1" />
                        <stop offset="60%" stopColor={stroke2} stopOpacity="0.6" />
                        <stop offset="100%" stopColor={stroke2} stopOpacity="0" />
                    </linearGradient>
                </defs>
                {svgContent}
            </svg>
        </motion.div>
    );
};

/* ─── SVG motif generators ─── */

function getSvgContent(variant: DividerVariant, stroke1: string, stroke2: string): React.ReactNode {
    switch (variant) {
        case 'diamond':
            return <DiamondMotif stroke1={stroke1} stroke2={stroke2} />;
        case 'ellipse':
            return <EllipseMotif stroke1={stroke1} stroke2={stroke2} />;
        case 'crescents':
            return <CrescentsMotif stroke1={stroke1} stroke2={stroke2} />;
        case 'minimal':
            return <MinimalMotif stroke1={stroke1} stroke2={stroke2} />;
        case 'flourish':
            return <FlourishMotif stroke1={stroke1} stroke2={stroke2} />;
        default:
            return <DiamondMotif stroke1={stroke1} stroke2={stroke2} />;
    }
}

interface MotifProps {
    stroke1: string;
    stroke2: string;
}

/**
 * Diamond — centered rotated square with flanking hairlines
 * ────── ◇ ──────
 */
const DiamondMotif = ({ stroke1, stroke2 }: MotifProps) => (
    <>
        {/* Left hairline */}
        <line
            x1="8"
            y1="12"
            x2="104"
            y2="12"
            stroke={'url(#lux-fade-l-diamond)'}
            strokeWidth="0.5"
        />
        {/* Right hairline */}
        <line
            x1="136"
            y1="12"
            x2="232"
            y2="12"
            stroke={'url(#lux-fade-r-diamond)'}
            strokeWidth="0.5"
        />
        {/* Outer diamond */}
        <rect
            x="114"
            y="6"
            width="12"
            height="12"
            rx="1"
            transform="rotate(45 120 12)"
            stroke={stroke1}
            strokeWidth="0.6"
            fill="none"
        />
        {/* Inner diamond (smaller, filled) */}
        <rect
            x="117"
            y="9"
            width="6"
            height="6"
            rx="0.5"
            transform="rotate(45 120 12)"
            fill={stroke2}
            opacity="0.35"
        />
        {/* Tiny accent dots flanking diamond */}
        <circle cx="100" cy="12" r="1" fill={stroke1} opacity="0.4" />
        <circle cx="140" cy="12" r="1" fill={stroke2} opacity="0.4" />
    </>
);

/**
 * Ellipse — soft oval lens with tapered wings
 * ─────── ⬭ ───────
 */
const EllipseMotif = ({ stroke1, stroke2 }: MotifProps) => (
    <>
        {/* Left wing */}
        <line
            x1="8"
            y1="12"
            x2="98"
            y2="12"
            stroke={'url(#lux-fade-l-ellipse)'}
            strokeWidth="0.5"
        />
        {/* Right wing */}
        <line
            x1="142"
            y1="12"
            x2="232"
            y2="12"
            stroke={'url(#lux-fade-r-ellipse)'}
            strokeWidth="0.5"
        />
        {/* Outer ellipse */}
        <ellipse cx="120" cy="12" rx="18" ry="6" stroke={stroke1} strokeWidth="0.5" fill="none" />
        {/* Inner ellipse */}
        <ellipse
            cx="120"
            cy="12"
            rx="10"
            ry="3.5"
            stroke={stroke2}
            strokeWidth="0.4"
            fill={stroke2}
            opacity="0.12"
        />
        {/* Center dot */}
        <circle cx="120" cy="12" r="1.2" fill={stroke1} opacity="0.5" />
    </>
);

/**
 * Crescents — mirrored crescent arcs framing a center dot
 * ──── )) • (( ────
 */
const CrescentsMotif = ({ stroke1, stroke2 }: MotifProps) => (
    <>
        {/* Left hairline */}
        <line
            x1="8"
            y1="12"
            x2="96"
            y2="12"
            stroke={'url(#lux-fade-l-crescents)'}
            strokeWidth="0.5"
        />
        {/* Right hairline */}
        <line
            x1="144"
            y1="12"
            x2="232"
            y2="12"
            stroke={'url(#lux-fade-r-crescents)'}
            strokeWidth="0.5"
        />
        {/* Left crescent pair */}
        <path
            d="M108 5 Q102 12 108 19"
            stroke={stroke1}
            strokeWidth="0.5"
            fill="none"
            strokeLinecap="round"
        />
        <path
            d="M112 6.5 Q107 12 112 17.5"
            stroke={stroke1}
            strokeWidth="0.4"
            fill="none"
            opacity="0.5"
            strokeLinecap="round"
        />
        {/* Right crescent pair (mirrored) */}
        <path
            d="M132 5 Q138 12 132 19"
            stroke={stroke2}
            strokeWidth="0.5"
            fill="none"
            strokeLinecap="round"
        />
        <path
            d="M128 6.5 Q133 12 128 17.5"
            stroke={stroke2}
            strokeWidth="0.4"
            fill="none"
            opacity="0.5"
            strokeLinecap="round"
        />
        {/* Center dot */}
        <circle cx="120" cy="12" r="1.5" fill={stroke1} opacity="0.45" />
        {/* Tiny ring around dot */}
        <circle
            cx="120"
            cy="12"
            r="3"
            stroke={stroke2}
            strokeWidth="0.35"
            fill="none"
            opacity="0.3"
        />
    </>
);

/**
 * Minimal — single hairline with centered dot
 * ──────────── • ────────────
 */
const MinimalMotif = ({ stroke1, stroke2 }: MotifProps) => (
    <>
        {/* Left hairline */}
        <line
            x1="20"
            y1="12"
            x2="114"
            y2="12"
            stroke={'url(#lux-fade-l-minimal)'}
            strokeWidth="0.5"
        />
        {/* Right hairline */}
        <line
            x1="126"
            y1="12"
            x2="220"
            y2="12"
            stroke={'url(#lux-fade-r-minimal)'}
            strokeWidth="0.5"
        />
        {/* Center dot */}
        <circle cx="120" cy="12" r="1.8" fill={stroke1} opacity="0.5" />
        {/* Subtle outer ring */}
        <circle
            cx="120"
            cy="12"
            r="4"
            stroke={stroke2}
            strokeWidth="0.3"
            fill="none"
            opacity="0.25"
        />
    </>
);

/**
 * Flourish — gentle S-curves meeting at a lozenge
 * ──~── ◆ ──~──
 */
const FlourishMotif = ({ stroke1, stroke2 }: MotifProps) => (
    <>
        {/* Left hairline */}
        <line
            x1="8"
            y1="12"
            x2="80"
            y2="12"
            stroke={'url(#lux-fade-l-flourish)'}
            strokeWidth="0.5"
        />
        {/* Right hairline */}
        <line
            x1="160"
            y1="12"
            x2="232"
            y2="12"
            stroke={'url(#lux-fade-r-flourish)'}
            strokeWidth="0.5"
        />
        {/* Left S-curve */}
        <path
            d="M82 12 C88 12, 92 6, 100 6 C104 6, 106 8, 108 10"
            stroke={stroke1}
            strokeWidth="0.5"
            fill="none"
            strokeLinecap="round"
        />
        <path
            d="M82 12 C88 12, 92 18, 100 18 C104 18, 106 16, 108 14"
            stroke={stroke1}
            strokeWidth="0.4"
            fill="none"
            opacity="0.4"
            strokeLinecap="round"
        />
        {/* Right S-curve (mirrored) */}
        <path
            d="M158 12 C152 12, 148 6, 140 6 C136 6, 134 8, 132 10"
            stroke={stroke2}
            strokeWidth="0.5"
            fill="none"
            strokeLinecap="round"
        />
        <path
            d="M158 12 C152 12, 148 18, 140 18 C136 18, 134 16, 132 14"
            stroke={stroke2}
            strokeWidth="0.4"
            fill="none"
            opacity="0.4"
            strokeLinecap="round"
        />
        {/* Center lozenge */}
        <rect
            x="114"
            y="6"
            width="12"
            height="12"
            rx="2"
            transform="rotate(45 120 12)"
            stroke={stroke1}
            strokeWidth="0.5"
            fill={stroke2}
            opacity="0.2"
        />
        {/* Inner dot */}
        <circle cx="120" cy="12" r="1.2" fill={stroke1} opacity="0.55" />
    </>
);

export default LuxuryDivider;
