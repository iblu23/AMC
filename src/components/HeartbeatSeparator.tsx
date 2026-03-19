'use client';

import { memo, useId, useRef } from 'react';
import { motion, useInView, useReducedMotion } from 'framer-motion';

/**
 * HeartbeatSeparator — EKG / cardiac-rhythm footer divider.
 *
 * Mirrors the smooth, fluid aesthetic of the original Partners shimmer line:
 * - A subtle, elegant EKG waveform repeating across the full width
 * - A single bright accent segment gliding continuously left→right (linear, infinite)
 * - Soft ambient glow for depth
 * - Reduced-motion users see a gentle static line
 */
const HeartbeatSeparator = memo(() => {
    const uid = useId();
    const ref = useRef<HTMLDivElement>(null);
    const isInView = useInView(ref, { once: true, amount: 0.3 });
    const prefersReducedMotion = useReducedMotion();

    const gradId = `ekg-g-${uid}`;
    const glowId = `ekg-gl-${uid}`;
    const shimmerGradId = `ekg-sh-${uid}`;
    const patternId = `ekg-p-${uid}`;
    const maskId = `ekg-m-${uid}`;

    // Seamless EKG tile: flat → P-wave → QRS spike → T-wave → flat (100 units wide, centred y=20)
    const ekgPath =
        'M0,20 L28,20 Q33,20 36,17 Q38,14 40,20 L46,20 L50,20 L54,5 L58,35 L62,13 L66,20 L72,20 Q76,20 78,17 Q81,13 84,20 L100,20';

    return (
        <div
            ref={ref}
            className="relative w-full select-none pointer-events-none"
            aria-hidden="true"
            style={{ height: '2.5rem' }}
        >
            {/* Ambient glow — dark plum base with warm gold centre */}
            <motion.div
                className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-6 blur-2xl"
                initial={{ opacity: 0 }}
                animate={isInView ? { opacity: 0.3 } : { opacity: 0 }}
                transition={{ duration: 1.2, ease: 'easeOut' }}
                style={{
                    background:
                        'linear-gradient(90deg, transparent 5%, rgba(45,32,44,0.18) 25%, rgba(206,162,119,0.14) 50%, rgba(45,32,44,0.18) 75%, transparent 95%)',
                }}
            />

            <motion.svg
                className="absolute inset-0 w-full h-full overflow-visible"
                viewBox="0 0 1200 40"
                preserveAspectRatio="none"
                initial={{ opacity: 0 }}
                animate={isInView ? { opacity: 1 } : { opacity: 0 }}
                transition={{ duration: 1.2, ease: 'easeOut' }}
            >
                <defs>
                    {/* Stroke gradient: dark plum base, symmetric fade */}
                    <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="transparent" />
                        <stop offset="8%" stopColor="rgba(45,32,44,0.20)" />
                        <stop offset="30%" stopColor="rgba(45,32,44,0.38)" />
                        <stop offset="50%" stopColor="rgba(45,32,44,0.45)" />
                        <stop offset="70%" stopColor="rgba(45,32,44,0.38)" />
                        <stop offset="92%" stopColor="rgba(45,32,44,0.20)" />
                        <stop offset="100%" stopColor="transparent" />
                    </linearGradient>

                    {/* Shimmer highlight — beige / off-white moving accent */}
                    <linearGradient id={shimmerGradId} x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="transparent" />
                        <stop offset="10%" stopColor="rgba(232,221,212,0.25)" />
                        <stop offset="25%" stopColor="rgba(245,236,227,0.55)" />
                        <stop offset="40%" stopColor="rgba(250,245,240,0.8)" />
                        <stop offset="50%" stopColor="rgba(255,252,248,0.95)" />
                        <stop offset="60%" stopColor="rgba(250,245,240,0.8)" />
                        <stop offset="75%" stopColor="rgba(245,236,227,0.55)" />
                        <stop offset="90%" stopColor="rgba(232,221,212,0.25)" />
                        <stop offset="100%" stopColor="transparent" />
                    </linearGradient>

                    {/* Soft glow */}
                    <filter id={glowId} x="-5%" y="-50%" width="110%" height="200%">
                        <feGaussianBlur stdDeviation="1.5" result="blur" />
                        <feMerge>
                            <feMergeNode in="blur" />
                            <feMergeNode in="SourceGraphic" />
                        </feMerge>
                    </filter>

                    {/* Tiling EKG pattern */}
                    <pattern id={patternId} patternUnits="userSpaceOnUse" width={100} height="40">
                        <path
                            d={ekgPath}
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    </pattern>

                    {/* Mask: travelling bright rectangle that reveals the shimmer layer */}
                    <mask id={maskId}>
                        <rect x="0" y="0" width="1200" height="40" fill="black" />
                        {!prefersReducedMotion ? (
                            <motion.rect
                                y="0"
                                width="200"
                                height="40"
                                fill="white"
                                rx="4"
                                initial={{ x: -200 }}
                                animate={{ x: [-200, 1400] }}
                                transition={{
                                    duration: 3,
                                    repeat: Infinity,
                                    ease: 'linear',
                                    repeatDelay: 0,
                                }}
                            />
                        ) : null}
                    </mask>
                </defs>

                {/* Layer 1: subtle dark plum baseline */}
                <line
                    x1="0"
                    y1="20"
                    x2="1200"
                    y2="20"
                    stroke="rgba(45,32,44,0.10)"
                    strokeWidth="0.5"
                />

                {/* Layer 2: static EKG waveform — dark plum */}
                <g style={{ color: `url(#${gradId})` }}>
                    <rect
                        x="0"
                        y="0"
                        width="1200"
                        height="40"
                        fill={`url(#${patternId})`}
                        opacity="0.6"
                    />
                </g>

                {/* Layer 3: beige/off-white shimmer gliding across the dark plum EKG path */}
                {!prefersReducedMotion && (
                    <g mask={`url(#${maskId})`}>
                        <g style={{ color: `url(#${shimmerGradId})` }} filter={`url(#${glowId})`}>
                            <rect
                                x="0"
                                y="0"
                                width="1200"
                                height="40"
                                fill={`url(#${patternId})`}
                                opacity="0.9"
                            />
                        </g>
                    </g>
                )}
            </motion.svg>
        </div>
    );
});

HeartbeatSeparator.displayName = 'HeartbeatSeparator';

export default HeartbeatSeparator;
