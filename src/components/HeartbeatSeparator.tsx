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

    const glowId = `ekg-gl-${uid}`;
    const glowSoftId = `ekg-gls-${uid}`;
    const plumPatternId = `ekg-pp-${uid}`;
    const shimmerPatternId = `ekg-sp-${uid}`;
    const shimmerGlowPatternId = `ekg-sgp-${uid}`;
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
            {/* Ambient glow — dark plum base */}
            <motion.div
                className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-6 blur-2xl"
                initial={{ opacity: 0 }}
                animate={isInView ? { opacity: 0.3 } : { opacity: 0 }}
                transition={{ duration: 1.2, ease: 'easeOut' }}
                style={{
                    background:
                        'linear-gradient(90deg, transparent 5%, rgba(120,85,115,0.14) 25%, rgba(140,100,135,0.10) 50%, rgba(120,85,115,0.14) 75%, transparent 95%)',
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
                    {/* Soft glow filter */}
                    <filter id={glowId} x="-5%" y="-50%" width="110%" height="200%">
                        <feGaussianBlur stdDeviation="1.5" result="blur" />
                        <feMerge>
                            <feMergeNode in="blur" />
                            <feMergeNode in="SourceGraphic" />
                        </feMerge>
                    </filter>

                    {/* Wider off-white glow filter for halo effect */}
                    <filter id={glowSoftId} x="-8%" y="-80%" width="116%" height="260%">
                        <feGaussianBlur stdDeviation="3.5" result="softBlur" />
                        <feMerge>
                            <feMergeNode in="softBlur" />
                        </feMerge>
                    </filter>

                    {/* EKG pattern — soft plum stroke (static base line) */}
                    <pattern
                        id={plumPatternId}
                        patternUnits="userSpaceOnUse"
                        width={100}
                        height="40"
                    >
                        <path
                            d={ekgPath}
                            fill="none"
                            stroke="rgba(140,105,135,0.55)"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    </pattern>

                    {/* EKG pattern — white-to-gold stroke (shimmer overlay) */}
                    <pattern
                        id={shimmerPatternId}
                        patternUnits="userSpaceOnUse"
                        width={100}
                        height="40"
                    >
                        <path
                            d={ekgPath}
                            fill="none"
                            stroke="rgba(206,162,119,0.95)"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    </pattern>

                    {/* EKG pattern — off-white glow halo behind gold */}
                    <pattern
                        id={shimmerGlowPatternId}
                        patternUnits="userSpaceOnUse"
                        width={100}
                        height="40"
                    >
                        <path
                            d={ekgPath}
                            fill="none"
                            stroke="rgba(255,250,242,0.7)"
                            strokeWidth="4"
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
                                width="240"
                                height="40"
                                fill="white"
                                rx="4"
                                initial={{ x: -240 }}
                                animate={{ x: [-240, 1440] }}
                                transition={{
                                    duration: 3.5,
                                    repeat: Infinity,
                                    ease: 'linear',
                                    repeatDelay: 0,
                                }}
                            />
                        ) : null}
                    </mask>
                </defs>

                {/* Layer 1: subtle soft plum baseline */}
                <line
                    x1="0"
                    y1="20"
                    x2="1200"
                    y2="20"
                    stroke="rgba(140,100,135,0.12)"
                    strokeWidth="0.5"
                />

                {/* Layer 2: static EKG waveform — soft plum */}
                <rect x="0" y="0" width="1200" height="40" fill={`url(#${plumPatternId})`} />

                {/* Layer 3: off-white glow halo + gold shimmer gliding over plum EKG */}
                {!prefersReducedMotion && (
                    <g mask={`url(#${maskId})`}>
                        {/* Off-white glow halo (wider, softer) */}
                        <g filter={`url(#${glowSoftId})`}>
                            <rect
                                x="0"
                                y="0"
                                width="1200"
                                height="40"
                                fill={`url(#${shimmerGlowPatternId})`}
                            />
                        </g>
                        {/* Gold shimmer core */}
                        <g filter={`url(#${glowId})`}>
                            <rect
                                x="0"
                                y="0"
                                width="1200"
                                height="40"
                                fill={`url(#${shimmerPatternId})`}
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
