'use client';

import React, { memo, type ReactNode, type CSSProperties } from 'react';
import { cn } from '@/design-system/utils/cn';

// ─── AMC Design System Tokens ───────────────────────────────────────────────
const TOKENS = {
    // Plum jewel tones
    plumDeep: '#775262',
    plumDark: '#5B3B4A',
    plumDarker: '#3F212E',
    plumLight: '#977C89',
    plumSoft: '#AE919D',

    // Champagne neutrals
    champagne: '#CEA378',
    champagneDark: '#B8845A',

    // Glass surfaces
    glassWhite10: 'rgba(255,255,255,0.10)',
    glassWhite20: 'rgba(255,255,255,0.20)',
    glassWhite42: 'rgba(255,255,255,0.42)',
    glassWhite48: 'rgba(255,255,255,0.48)',
    glassWhite92: 'rgba(255,255,255,0.92)',

    // Border tokens
    borderGlass: 'rgba(206,163,120,0.18)',
    borderGlassStrong: 'rgba(206,163,120,0.38)',
    borderPlum: 'rgba(93,58,93,0.28)',

    // Text
    textPrimary: '#2E192B',
    textSecondary: 'rgba(46,25,43,0.82)',

    // Backdrop
    backdropFilter: 'blur(24px) saturate(1.45) brightness(1.02)',
} as const;

// ─── Layer Styles ─────────────────────────────────────────────────────────────

/** L0: Ambient glow behind the panel */
const ambientGlowStyle: CSSProperties = {
    position: 'absolute',
    inset: '-6px',
    borderRadius: '1.5rem',
    background: `
        radial-gradient(ellipse at 30% 20%, rgba(125,95,112,0.15) 0%, transparent 50%),
        radial-gradient(ellipse at 70% 80%, rgba(201,176,146,0.12) 0%, transparent 45%)
    `,
    filter: 'blur(20px)',
    opacity: 0.6,
    zIndex: 0,
    pointerEvents: 'none',
};

/** L1: Violet-gold luminescence halo */
const luminescenceStyle: CSSProperties = {
    position: 'absolute',
    inset: '-1.5px',
    borderRadius: '1.4rem',
    padding: '2px',
    background: `
        linear-gradient(
            135deg,
            rgba(119,82,98,0.35) 0%,
            rgba(174,145,157,0.25) 25%,
            rgba(206,163,120,0.30) 50%,
            rgba(174,145,157,0.25) 75%,
            rgba(119,82,98,0.35) 100%
        )
    `,
    WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
    WebkitMaskComposite: 'xor',
    maskComposite: 'exclude',
    zIndex: 1,
    pointerEvents: 'none',
};

/** L2: Gradient border frame */
const borderFrameStyle: CSSProperties = {
    position: 'absolute',
    inset: '0',
    borderRadius: '1.25rem',
    padding: '1px',
    background: `
        linear-gradient(
            148deg,
            rgba(91,59,74,0.65) 0%,
            rgba(119,82,98,0.55) 20%,
            rgba(151,124,137,0.45) 40%,
            rgba(206,163,120,0.50) 50%,
            rgba(151,124,137,0.45) 60%,
            rgba(134,104,119,0.55) 80%,
            rgba(63,33,46,0.65) 100%
        )
    `,
    WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
    WebkitMaskComposite: 'xor',
    maskComposite: 'exclude',
    zIndex: 2,
    pointerEvents: 'none',
};

/** L3 & L4: Main frosted glass body with inner gradient */
const glassBodyStyle: CSSProperties = {
    position: 'relative',
    borderRadius: '1.25rem',
    background: `
        linear-gradient(
            160deg,
            rgba(255,253,250,0.88) 0%,
            rgba(252,248,242,0.82) 35%,
            rgba(250,245,238,0.76) 65%,
            rgba(248,243,235,0.70) 100%
        )
    `,
    backdropFilter: TOKENS.backdropFilter,
    WebkitBackdropFilter: TOKENS.backdropFilter,
    border: `1px solid ${TOKENS.borderGlass}`,
    boxShadow: `
        0 1px 0 ${TOKENS.glassWhite92} inset,
        0 8px 32px rgba(0,0,0,0.06),
        0 2px 8px rgba(119,82,98,0.06)
    `,
    zIndex: 3,
};

/** L5: Radial highlight bloom (top edge) */
const highlightBloomStyle: CSSProperties = {
    position: 'absolute',
    top: 0,
    left: '10%',
    right: '10%',
    height: '1px',
    background: `
        linear-gradient(
            90deg,
            transparent 0%,
            rgba(255,255,255,0.70) 20%,
            rgba(206,163,120,0.40) 50%,
            rgba(255,255,255,0.70) 80%,
            transparent 100%
        )
    `,
    zIndex: 4,
    pointerEvents: 'none',
};

/** Inner soft glow (bottom edge) */
const innerGlowStyle: CSSProperties = {
    position: 'absolute',
    bottom: 0,
    left: '5%',
    right: '5%',
    height: '40%',
    borderRadius: '0 0 1.25rem 1.25rem',
    background: `
        linear-gradient(
            to top,
            rgba(206,163,120,0.08) 0%,
            transparent 100%
        )
    `,
    zIndex: 4,
    pointerEvents: 'none',
};

/** Specular highlight (subtle sheen) */
const specularStyle: CSSProperties = {
    position: 'absolute',
    top: '8%',
    left: '15%',
    width: '25%',
    height: '35%',
    borderRadius: '50%',
    background: `
        radial-gradient(
            ellipse at center,
            rgba(255,255,255,0.25) 0%,
            transparent 70%
        )
    `,
    filter: 'blur(8px)',
    zIndex: 4,
    pointerEvents: 'none',
    opacity: 0.6,
};

// ─── Animation Keyframes (injected once) ──────────────────────────────────────
const shimmerKeyframes = `
@keyframes procedureNameShimmer {
    0%, 100% { background-position: 200% 0; }
    50% { background-position: -200% 0; }
}

@keyframes procedureNameFloat {
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(-1px); }
}
`;

// ─── Component Interface ──────────────────────────────────────────────────────
export interface ProcedureNameGlassWrapperProps {
    children: ReactNode;
    id?: string;
    className?: string;
    /** Visual hierarchy level - affects padding and typography scale */
    hierarchy?: 'primary' | 'secondary';
    /** Optional kicker/eyebrow text above the main name */
    kicker?: string;
    /** Enable subtle hover lift effect */
    interactive?: boolean;
    /** Additional styles for the inner content container */
    contentClassName?: string;
}

// ─── Main Component ───────────────────────────────────────────────────────────
export const ProcedureNameGlassWrapper = memo(
    ({
        children,
        id,
        className,
        hierarchy = 'primary',
        kicker,
        interactive = true,
        contentClassName,
    }: ProcedureNameGlassWrapperProps) => {
        const isPrimary = hierarchy === 'primary';

        // ─── Elegant Typography System ────────────────────────────────────────────
        // Premium medical aesthetic: refined kerning, optical alignment, calm hierarchy
        const typographyStyles: CSSProperties = {
            fontFamily:
                "var(--font-poltawski-nowy), 'Poltawski Nowy', 'Playfair Display', var(--font-heading), serif",
            fontWeight: isPrimary ? 500 : 450,
            letterSpacing: '-0.025em',
            lineHeight: isPrimary ? 1.18 : 1.24,
            color: TOKENS.plumDeep,
            // Advanced typography features
            fontKerning: 'normal',
            fontFeatureSettings: '"kern" 1, "liga" 1, "calt" 1',
            fontOpticalSizing: 'auto',
            textRendering: 'optimizeLegibility',
            WebkitFontSmoothing: 'antialiased',
            MozOsxFontSmoothing: 'grayscale',
        };

        // Kicker/eyebrow with expanded tracking for luxury pacing
        const kickerStyles: CSSProperties = {
            fontFamily:
                "var(--font-body), 'Inter', 'Montserrat', system-ui, sans-serif",
            fontSize: isPrimary ? '0.6875rem' : '0.625rem',
            fontWeight: 550,
            letterSpacing: '0.22em',
            textTransform: 'uppercase',
            color: TOKENS.textSecondary,
            fontKerning: 'normal',
            textRendering: 'optimizeLegibility',
        };

        // Micro-label for optional hierarchy indicator (e.g., "Procedure", "Treatment")
        const microLabelStyles: CSSProperties = {
            fontFamily:
                "var(--font-body), 'Inter', system-ui, sans-serif",
            fontSize: '0.5625rem',
            fontWeight: 600,
            letterSpacing: '0.18em',
            textTransform: 'uppercase',
            color: TOKENS.plumDeep,
            opacity: 0.7,
        };

        return (
            <>
                {/* Inject keyframes once */}
                <style>{shimmerKeyframes}</style>

                <div
                    id={id}
                    className={cn(
                        'relative inline-flex',
                        isPrimary ? 'max-w-full' : 'max-w-md',
                        interactive && 'transition-transform duration-300 ease-out',
                        className
                    )}
                    style={{
                        // Contain the absolute layers
                        isolation: 'isolate',
                    }}
                >
                    {/* L0: Ambient glow */}
                    <div style={ambientGlowStyle} aria-hidden="true" />

                    {/* L1: Luminescence halo */}
                    <div style={luminescenceStyle} aria-hidden="true" />

                    {/* L2: Gradient border frame */}
                    <div style={borderFrameStyle} aria-hidden="true" />

                    {/* L3 & L4: Main glass body */}
                    <div
                        style={glassBodyStyle}
                        className={cn(
                            'flex flex-col',
                            isPrimary
                                ? 'px-3.5 py-3 sm:px-5 sm:py-4 md:px-6 md:py-5'
                                : 'px-3 py-2.5 sm:px-4 sm:py-3 md:px-5 md:py-4'
                        )}
                    >
                        {/* L5: Radial highlight bloom (top edge sheen) */}
                        <div style={highlightBloomStyle} aria-hidden="true" />

                        {/* Inner soft glow (bottom) */}
                        <div style={innerGlowStyle} aria-hidden="true" />

                        {/* Specular highlight (subtle glass reflection) */}
                        <div style={specularStyle} aria-hidden="true" />

                        {/* Animated shimmer overlay */}
                        <div
                            className="pointer-events-none absolute inset-0 overflow-hidden rounded-[1.25rem] sm:rounded-[1.5rem]"
                            aria-hidden="true"
                        >
                            <div
                                className="absolute inset-0 opacity-[0.025]"
                                style={{
                                    background: `
                                        linear-gradient(
                                            120deg,
                                            transparent 20%,
                                            rgba(206,163,120,0.4) 36%,
                                            rgba(255,253,250,0.6) 42%,
                                            rgba(206,163,120,0.4) 48%,
                                            transparent 64%
                                        )
                                    `,
                                    backgroundSize: '200% 100%',
                                    animation: 'procedureNameShimmer 8s ease-in-out infinite',
                                }}
                            />
                        </div>

                        {/* Content container */}
                        <div
                            className={cn(
                                'relative z-10',
                                contentClassName
                            )}
                        >
                            {/* Optional kicker/eyebrow */}
                            {kicker && (
                                <span
                                    className="mb-1.5 block"
                                    style={kickerStyles}
                                >
                                    {kicker}
                                </span>
                            )}

                            {/* Main procedure name with elegant first-letter treatment */}
                            <h2
                                className={cn(
                                    'm-0 font-medium',
                                    isPrimary
                                        ? 'text-[1.375rem] sm:text-[1.625rem] md:text-[1.875rem]'
                                        : 'text-[1.125rem] sm:text-[1.25rem]',
                                    'tracking-tight leading-[1.15]'
                                )}
                                style={typographyStyles}
                            >
                                {children}
                            </h2>

                            {/* Subtle decorative rule beneath */}
                            <div
                                className="mt-3 h-px w-16 sm:w-20"
                                style={{
                                    background: `linear-gradient(
                                        90deg,
                                        rgba(119,82,98,0.35) 0%,
                                        rgba(206,163,120,0.45) 50%,
                                        transparent 100%
                                    )`,
                                }}
                                aria-hidden="true"
                            />
                        </div>
                    </div>
                </div>
            </>
        );
    }
);

ProcedureNameGlassWrapper.displayName = 'ProcedureNameGlassWrapper';

export default ProcedureNameGlassWrapper;
