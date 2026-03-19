'use client';

import { memo, useId, useRef, useState, useEffect } from 'react';
import { motion, useInView, useReducedMotion } from 'framer-motion';

/**
 * HeartbeatSeparator — Enhanced EKG cardiac-rhythm footer divider.
 *
 * Enhancements over original:
 * ① Inverted palette: warm cream background, deep plum shimmer trace
 * ② Medically accurate PQRST with U-wave, proper PR/ST segments
 * ③ Dual-trace: main lead II + offset ghost lead III (staggered pattern)
 * ④ Authentic EKG paper grid (large 50px + small 10px subdivisions)
 * ⑤ Animated BPM readout with realistic HR drift
 * ⑥ "LEAD II" label and SpO2 display on opposite side
 * ⑦ Breathing ambient glow synced to cycle duration
 * ⑧ Ultra + soft + core three-layer shimmer glow stack
 * ⑨ Dashed isoelectric baseline reference line
 * ⑩ Reduced-motion: clean static waveform, no shimmer
 */
const HeartbeatSeparator = memo(() => {
    const uid = useId();
    const ref = useRef<HTMLDivElement>(null);
    const isInView = useInView(ref, { once: true, amount: 0.3 });
    const prefersReducedMotion = useReducedMotion();

    /* ── Live BPM drift ─────────────────────────────────── */
    const [bpm, setBpm] = useState(72);
    const [spo2] = useState(98);

    useEffect(() => {
        if (!isInView || prefersReducedMotion) return;
        const interval = setInterval(() => {
            setBpm((prev) => Math.max(68, Math.min(76, prev + (Math.random() > 0.5 ? 1 : -1))));
        }, 3200);
        return () => clearInterval(interval);
    }, [isInView, prefersReducedMotion]);

    /* ── Unique SVG IDs ─────────────────────────────────── */
    const id = (name: string) => `ekg-${name}-${uid}`;

    /* ── PQRST waveform (tile: 200 × 60, baseline y=34)
     *
     * Anatomy:
     *  [flat lead-in] → P-wave (atrial depol) → PR segment →
     *  Q dip → R spike → S nadir → ST segment → T-wave → U-wave → [flat tail]
     *
     * Measurements keep QRS width ~0.08 s equivalent,
     * T-wave broader & asymmetric (realistic Einthoven).           */
    const TILE = 200;
    const BL = 34; // baseline y
    const ekgMain =
        /* iso lead-in */ `M0,${BL} L38,${BL} ` +
        /* P wave — smooth bump */ `C40,${BL} 42,${BL - 10} 45,${BL - 12} C48,${BL - 14} 51,${BL - 12} 54,${BL - 9} C57,${BL - 4} 59,${BL} 61,${BL} ` +
        /* PR segment */ `L70,${BL} ` +
        /* Q dip */ `L72,${BL + 4} ` +
        /* R spike (tall, sharp) */ `L75,${BL - 30} ` +
        /* S nadir */ `L78,${BL + 14} ` +
        /* S recovery */ `L81,${BL} ` +
        /* ST segment (slight physiological elevation) */ `L91,${BL - 1} ` +
        /* T wave — asymmetric, broader */ `C93,${BL - 1} 96,${BL - 15} 100,${BL - 17} C104,${BL - 19} 108,${BL - 13} 112,${BL - 6} C115,${BL - 2} 117,${BL} 119,${BL} ` +
        /* U wave (subtle notch) */ `C121,${BL} 122,${BL - 4} 124,${BL - 5} C126,${BL - 4} 127,${BL} 129,${BL} ` +
        /* iso tail */ `L${TILE},${BL}`;

    /* Lead III / reference trace (offset X by 100, slightly different morphology) */
    const ekgRef =
        `M0,${BL} L42,${BL} ` +
        `C44,${BL} 46,${BL - 7} 49,${BL - 9} C52,${BL - 11} 55,${BL - 9} 58,${BL - 6} C60,${BL - 3} 62,${BL} 64,${BL} ` +
        `L72,${BL} ` +
        `L74,${BL + 3} ` +
        `L77,${BL - 25} ` +
        `L80,${BL + 11} ` +
        `L83,${BL} ` +
        `L92,${BL} ` +
        `C94,${BL} 97,${BL - 12} 101,${BL - 14} C105,${BL - 16} 109,${BL - 10} 113,${BL - 5} C116,${BL - 1} 118,${BL} 121,${BL} ` +
        `L${TILE},${BL}`;

    /* ── Timing ─────────────────────────────────────────── */
    const CYCLE = 3.2; // seconds per sweep
    const SHIMMER = 260; // px width of the traveling window
    const W = 1400;
    const H = 60;

    return (
        <div
            ref={ref}
            className="relative w-full select-none pointer-events-none"
            aria-hidden="true"
            style={{ height: '5rem' }}
        >
            {/* ① Monitor background — warm cream strip */}
            <div
                className="absolute inset-0"
                style={{
                    background:
                        'linear-gradient(180deg, rgba(218,202,182,0.55) 0%, rgba(230,216,196,0.82) 50%, rgba(218,202,182,0.55) 100%)',
                }}
            />

            {/* ② EKG paper grid — two-level (large squares + subdivisions) */}
            <svg
                className="absolute inset-0 w-full h-full"
                viewBox={`0 0 ${W} ${H}`}
                preserveAspectRatio="none"
            >
                <defs>
                    <pattern id={id('gsm')} patternUnits="userSpaceOnUse" width="10" height="10">
                        <path
                            d="M10,0 L0,0 0,10"
                            fill="none"
                            stroke="rgba(80,50,70,0.06)"
                            strokeWidth="0.5"
                        />
                    </pattern>
                    <pattern id={id('glg')} patternUnits="userSpaceOnUse" width="50" height="50">
                        <rect width="50" height="50" fill={`url(#${id('gsm')})`} />
                        <path
                            d="M50,0 L0,0 0,50"
                            fill="none"
                            stroke="rgba(80,50,70,0.14)"
                            strokeWidth="0.8"
                        />
                    </pattern>
                </defs>
                <rect width={W} height={H} fill={`url(#${id('glg')})`} />
            </svg>

            {/* ③ CRT scanlines */}
            <div
                className="absolute inset-0"
                style={{
                    background:
                        'repeating-linear-gradient(0deg, rgba(255,255,255,0.06) 0px, rgba(255,255,255,0.06) 1px, transparent 1px, transparent 3px)',
                }}
            />

            {/* ④ Vignette — lighter edges */}
            <div
                className="absolute inset-0"
                style={{
                    background:
                        'radial-gradient(ellipse 100% 100% at 50% 50%, transparent 25%, rgba(240,230,220,0.55) 100%)',
                }}
            />

            {/* ⑤ BPM readout — left */}
            <motion.div
                className="absolute left-5 top-1/2 -translate-y-1/2"
                style={{ fontFamily: '"Courier New", Courier, monospace' }}
                initial={{ opacity: 0, x: -6 }}
                animate={isInView ? { opacity: 1, x: 0 } : { opacity: 0, x: -6 }}
                transition={{ duration: 1.1, delay: 0.5, ease: 'easeOut' }}
            >
                <div
                    style={{
                        color: 'rgba(80,50,70,0.45)',
                        fontSize: '0.42rem',
                        letterSpacing: '0.12em',
                        marginBottom: '1px',
                    }}
                >
                    HR BPM
                </div>
                <motion.div
                    key={bpm}
                    style={{
                        color: 'rgba(45,32,44,0.82)',
                        fontSize: '0.85rem',
                        letterSpacing: '0.06em',
                        fontVariantNumeric: 'tabular-nums',
                    }}
                    initial={{ opacity: 0.55 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.25 }}
                >
                    {bpm}
                </motion.div>
            </motion.div>

            {/* ⑥ SpO2 + LEAD label — right */}
            <motion.div
                className="absolute right-5 top-1/2 -translate-y-1/2 text-right"
                style={{ fontFamily: '"Courier New", Courier, monospace' }}
                initial={{ opacity: 0, x: 6 }}
                animate={isInView ? { opacity: 1, x: 0 } : { opacity: 0, x: 6 }}
                transition={{ duration: 1.1, delay: 0.7, ease: 'easeOut' }}
            >
                <div
                    style={{
                        color: 'rgba(80,50,70,0.45)',
                        fontSize: '0.42rem',
                        letterSpacing: '0.12em',
                        marginBottom: '1px',
                    }}
                >
                    SpO₂ %
                </div>
                <div
                    style={{
                        color: 'rgba(45,32,44,0.82)',
                        fontSize: '0.85rem',
                        letterSpacing: '0.06em',
                    }}
                >
                    {spo2}
                </div>
                <div
                    style={{
                        color: 'rgba(80,50,70,0.30)',
                        fontSize: '0.38rem',
                        letterSpacing: '0.18em',
                        marginTop: '2px',
                    }}
                >
                    LEAD II
                </div>
            </motion.div>

            {/* ⑦ Breathing ambient glow */}
            <motion.div
                className="absolute inset-x-32 top-1/2 -translate-y-1/2 blur-3xl"
                style={{ height: '2rem' }}
                initial={{ opacity: 0 }}
                animate={isInView ? { opacity: [0.15, 0.38, 0.15] } : { opacity: 0 }}
                transition={{ duration: CYCLE, repeat: Infinity, ease: 'easeInOut' }}
            >
                <div
                    className="w-full h-full"
                    style={{
                        background:
                            'linear-gradient(90deg, transparent 5%, rgba(160,115,195,0.14) 20%, rgba(206,162,119,0.18) 38%, rgba(245,238,228,0.12) 50%, rgba(206,162,119,0.18) 62%, rgba(160,115,195,0.14) 80%, transparent 95%)',
                    }}
                />
            </motion.div>

            {/* ⑧ Main waveform SVG */}
            <motion.svg
                className="absolute inset-0 w-full h-full overflow-visible"
                viewBox={`0 0 ${W} ${H}`}
                preserveAspectRatio="none"
                initial={{ opacity: 0 }}
                animate={isInView ? { opacity: 1 } : { opacity: 0 }}
                transition={{ duration: 1.3, ease: 'easeOut' }}
            >
                <defs>
                    {/* Glow filters — three sizes for layered halo */}
                    <filter id={id('glo')} x="-5%" y="-100%" width="110%" height="300%">
                        <feGaussianBlur stdDeviation="1.2" result="b" />
                        <feMerge>
                            <feMergeNode in="b" />
                            <feMergeNode in="SourceGraphic" />
                        </feMerge>
                    </filter>
                    <filter id={id('gmd')} x="-10%" y="-160%" width="120%" height="420%">
                        <feGaussianBlur stdDeviation="4.5" result="b" />
                        <feMerge>
                            <feMergeNode in="b" />
                        </feMerge>
                    </filter>
                    <filter id={id('gbg')} x="-15%" y="-250%" width="130%" height="600%">
                        <feGaussianBlur stdDeviation="10" result="b" />
                        <feMerge>
                            <feMergeNode in="b" />
                        </feMerge>
                    </filter>

                    {/* Shimmer gradient — soft fade at leading/trailing edge */}
                    <linearGradient id={id('sg')} x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0" stopColor="white" stopOpacity="0" />
                        <stop offset="0.07" stopColor="white" stopOpacity="0.55" />
                        <stop offset="0.30" stopColor="white" stopOpacity="1" />
                        <stop offset="0.82" stopColor="white" stopOpacity="1" />
                        <stop offset="1" stopColor="white" stopOpacity="0" />
                    </linearGradient>

                    {/* ── Waveform patterns ── */}

                    {/* Ghost afterimage (warm muted, offset) */}
                    <pattern id={id('gh')} patternUnits="userSpaceOnUse" width={TILE} height={H}>
                        <path
                            d={ekgMain}
                            fill="none"
                            stroke="rgba(180,160,130,0.13)"
                            strokeWidth="1"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            transform="translate(3.5,1.5)"
                        />
                    </pattern>

                    {/* Static base trace — muted plum on cream */}
                    <pattern id={id('pp')} patternUnits="userSpaceOnUse" width={TILE} height={H}>
                        <path
                            d={ekgMain}
                            fill="none"
                            stroke="rgba(100,65,120,0.38)"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    </pattern>

                    {/* Reference lead (offset tile by 100 for stagger) */}
                    <pattern
                        id={id('rf')}
                        patternUnits="userSpaceOnUse"
                        width={TILE}
                        height={H}
                        x="100"
                    >
                        <path
                            d={ekgRef}
                            fill="none"
                            stroke="rgba(90,55,110,0.15)"
                            strokeWidth="1"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    </pattern>

                    {/* Shimmer: gold core */}
                    <pattern id={id('sc')} patternUnits="userSpaceOnUse" width={TILE} height={H}>
                        <path
                            d={ekgMain}
                            fill="none"
                            stroke="rgba(206,162,119,0.95)"
                            strokeWidth="2.1"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    </pattern>

                    {/* Shimmer: purple-gold mid-glow */}
                    <pattern id={id('sm')} patternUnits="userSpaceOnUse" width={TILE} height={H}>
                        <path
                            d={ekgMain}
                            fill="none"
                            stroke="rgba(185,145,185,0.50)"
                            strokeWidth="6.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    </pattern>

                    {/* Shimmer: lavender-cream ultra-halo */}
                    <pattern id={id('su')} patternUnits="userSpaceOnUse" width={TILE} height={H}>
                        <path
                            d={ekgMain}
                            fill="none"
                            stroke="rgba(225,215,235,0.25)"
                            strokeWidth="14"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    </pattern>

                    {/* Shimmer: purple accent inner glow */}
                    <pattern id={id('sp')} patternUnits="userSpaceOnUse" width={TILE} height={H}>
                        <path
                            d={ekgMain}
                            fill="none"
                            stroke="rgba(155,105,210,0.40)"
                            strokeWidth="3.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    </pattern>

                    {/* Ref lead shimmer */}
                    <pattern
                        id={id('rs')}
                        patternUnits="userSpaceOnUse"
                        width={TILE}
                        height={H}
                        x="100"
                    >
                        <path
                            d={ekgRef}
                            fill="none"
                            stroke="rgba(190,160,210,0.45)"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    </pattern>

                    {/* Shimmer mask */}
                    <mask id={id('mk')}>
                        <rect x="0" y="0" width={W} height={H} fill="black" />
                        {!prefersReducedMotion && (
                            <motion.rect
                                y="0"
                                width={SHIMMER}
                                height={H}
                                fill={`url(#${id('sg')})`}
                                rx="3"
                                initial={{ x: -SHIMMER }}
                                animate={{ x: [-SHIMMER, W + SHIMMER] }}
                                transition={{
                                    duration: CYCLE,
                                    repeat: Infinity,
                                    ease: 'linear',
                                }}
                            />
                        )}
                    </mask>
                </defs>

                {/* Dashed isoelectric baseline reference */}
                <line
                    x1="0"
                    y1={BL}
                    x2={W}
                    y2={BL}
                    stroke="rgba(80,60,50,0.10)"
                    strokeWidth="0.6"
                    strokeDasharray="3 6"
                />

                {/* Ghost afterimage */}
                <rect x="0" y="0" width={W} height={H} fill={`url(#${id('gh')})`} />

                {/* Reference lead (faint staggered trace) */}
                <rect x="0" y="0" width={W} height={H} fill={`url(#${id('rf')})`} />

                {/* Static main trace — dusty lavender */}
                <rect x="0" y="0" width={W} height={H} fill={`url(#${id('pp')})`} />

                {/* ── Four-layer shimmer stack (gold → purple → cream) ── */}
                {!prefersReducedMotion && (
                    <g mask={`url(#${id('mk')})`}>
                        {/* Layer A — lavender-cream ultra halo */}
                        <g filter={`url(#${id('gbg')})`}>
                            <rect x="0" y="0" width={W} height={H} fill={`url(#${id('su')})`} />
                        </g>
                        {/* Layer B — purple-gold mid glow */}
                        <g filter={`url(#${id('gmd')})`}>
                            <rect x="0" y="0" width={W} height={H} fill={`url(#${id('sm')})`} />
                        </g>
                        {/* Layer B² — purple accent inner glow */}
                        <g filter={`url(#${id('glo')})`} opacity="0.65">
                            <rect x="0" y="0" width={W} height={H} fill={`url(#${id('sp')})`} />
                        </g>
                        {/* Layer C — gold sharp core */}
                        <g filter={`url(#${id('glo')})`}>
                            <rect x="0" y="0" width={W} height={H} fill={`url(#${id('sc')})`} />
                        </g>
                        {/* Ref lead lit by same shimmer */}
                        <g filter={`url(#${id('gmd')})`} opacity="0.45">
                            <rect x="0" y="0" width={W} height={H} fill={`url(#${id('rs')})`} />
                        </g>
                    </g>
                )}

                {/* Tracking dot — gold with purple-cream corona */}
                {!prefersReducedMotion && (
                    <motion.circle
                        cy={BL}
                        r="2.8"
                        fill="rgba(206,162,119,0.96)"
                        style={{
                            filter: 'drop-shadow(0 0 3px rgba(206,162,119,0.90)) drop-shadow(0 0 8px rgba(155,105,210,0.55)) drop-shadow(0 0 18px rgba(240,232,224,0.45))',
                        }}
                        initial={{ cx: -12 }}
                        animate={{ cx: [-12, W + SHIMMER] }}
                        transition={{
                            duration: CYCLE,
                            repeat: Infinity,
                            ease: 'linear',
                        }}
                    />
                )}

                {/* Trailing comet tail behind tracking dot */}
                {!prefersReducedMotion && (
                    <motion.line
                        y1={BL}
                        y2={BL}
                        stroke="rgba(195,170,215,0.22)"
                        strokeWidth="1.2"
                        strokeLinecap="round"
                        style={{ filter: 'blur(1px)' }}
                        initial={{ x1: -50, x2: -12 }}
                        animate={{
                            x1: [-50, W + SHIMMER - 38],
                            x2: [-12, W + SHIMMER],
                        }}
                        transition={{
                            duration: CYCLE,
                            repeat: Infinity,
                            ease: 'linear',
                        }}
                    />
                )}
            </motion.svg>
        </div>
    );
});

HeartbeatSeparator.displayName = 'HeartbeatSeparator';
export default HeartbeatSeparator;
