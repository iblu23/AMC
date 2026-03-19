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
    const pathRef = useRef<SVGPathElement>(null);
    const dotRef = useRef<SVGCircleElement>(null);
    const tailRef = useRef<SVGPolylineElement>(null);
    const maskRectRef = useRef<SVGRectElement>(null);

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
    const CYCLE = 7.2; // seconds per sweep (slower, more readable travel)
    const SHIMMER = 12; // px width of the traveling window (dot-like sweep)
    const W = 1400;
    const H = 60;

    /* ── Path-following shimmer + dot animation ─────────── */
    useEffect(() => {
        if (prefersReducedMotion || !isInView) return;
        const path = pathRef.current;
        const dot = dotRef.current;
        const tail = tailRef.current;
        const maskRect = maskRectRef.current;
        if (!path || !dot || !maskRect || !tail) return;

        /* Sample the single-tile EKG path to build an x→y lookup */
        const totalLen = path.getTotalLength();
        const numSamples = 2000;
        const sampled: { x: number; y: number }[] = [];
        for (let i = 0; i <= numSamples; i++) {
            const pt = path.getPointAtLength((i / numSamples) * totalLen);
            sampled.push({ x: pt.x, y: pt.y });
        }

        /* Integer-indexed lookup: x (0..TILE) → y */
        const lookup = new Float32Array(TILE + 1);
        lookup.fill(BL);
        let si = 0;
        for (let xi = 0; xi <= TILE; xi++) {
            while (si < sampled.length - 1 && sampled[si + 1].x < xi) si++;
            if (si < sampled.length - 1) {
                const p0 = sampled[si];
                const p1 = sampled[si + 1];
                const dx = p1.x - p0.x;
                const t = dx === 0 ? 0 : (xi - p0.x) / dx;
                lookup[xi] = p0.y + t * (p1.y - p0.y);
            }
        }

        /* Synchronized rAF loop drives mask window, dot, and tail */
        const cycleMs = CYCLE * 1000;
        const range = W + SHIMMER * 2;
        const TAIL_LEN = 30; // px of trailing EKG line behind dot
        const TAIL_STEPS = 20; // number of polyline sample points in the tail
        let rafId: number;
        let start: number | null = null;

        const getY = (globalX: number): number => {
            if (globalX < 0 || globalX > W) return BL;
            const localX = ((globalX % TILE) + TILE) % TILE;
            const xi = Math.min(TILE, Math.max(0, Math.round(localX)));
            return lookup[xi];
        };

        const tick = (ts: number) => {
            if (start === null) start = ts;
            const progress = ((ts - start) % cycleMs) / cycleMs;
            const x = -SHIMMER + progress * range;

            /* Move shimmer reveal window */
            maskRect.setAttribute('x', String(x));

            /* Compute y from tiled waveform */
            const y = getY(x);
            dot.setAttribute('cx', String(x));
            dot.setAttribute('cy', String(y));

            /* Build trailing EKG tail polyline */
            let pts = '';
            for (let i = TAIL_STEPS; i >= 0; i--) {
                const tx = x - (TAIL_LEN * i) / TAIL_STEPS;
                const ty = getY(tx);
                pts += `${tx},${ty} `;
            }
            tail.setAttribute('points', pts);

            rafId = requestAnimationFrame(tick);
        };

        rafId = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(rafId);
    }, [isInView, prefersReducedMotion, CYCLE, SHIMMER, W, TILE, BL]);

    return (
        <div
            ref={ref}
            className="relative w-full select-none pointer-events-none"
            aria-hidden="true"
            style={{ height: '5rem' }}
        >
            {/* Background removed — native page background shows through */}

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
                            stroke="rgba(80,50,70,0.04)"
                            strokeWidth="0.5"
                        />
                    </pattern>
                    <pattern id={id('glg')} patternUnits="userSpaceOnUse" width="50" height="50">
                        <rect width="50" height="50" fill={`url(#${id('gsm')})`} />
                        <path
                            d="M50,0 L0,0 0,50"
                            fill="none"
                            stroke="rgba(80,50,70,0.08)"
                            strokeWidth="0.8"
                        />
                    </pattern>
                </defs>
                <rect width={W} height={H} fill={`url(#${id('glg')})`} />
            </svg>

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
                            'linear-gradient(90deg, transparent 5%, rgba(200,180,155,0.16) 25%, rgba(248,244,238,0.14) 50%, rgba(200,180,155,0.16) 75%, transparent 95%)',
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
                        <stop offset="0.35" stopColor="white" stopOpacity="0.72" />
                        <stop offset="0.50" stopColor="white" stopOpacity="1" />
                        <stop offset="0.65" stopColor="white" stopOpacity="0.72" />
                        <stop offset="1" stopColor="white" stopOpacity="0" />
                    </linearGradient>

                    {/* ── Waveform patterns ── */}

                    {/* Ghost afterimage (light purple, offset) */}
                    <pattern id={id('gh')} patternUnits="userSpaceOnUse" width={TILE} height={H}>
                        <path
                            d={ekgMain}
                            fill="none"
                            stroke="rgba(150,125,165,0.15)"
                            strokeWidth="1"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            transform="translate(3.5,1.5)"
                        />
                    </pattern>

                    {/* Static base trace — darker mauve-purple */}
                    <pattern id={id('pp')} patternUnits="userSpaceOnUse" width={TILE} height={H}>
                        <path
                            d={ekgMain}
                            fill="none"
                            stroke="rgba(115,85,100,0.45)"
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
                            stroke="rgba(125,100,145,0.18)"
                            strokeWidth="1"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    </pattern>

                    {/* Shimmer: off-white core */}
                    <pattern id={id('sc')} patternUnits="userSpaceOnUse" width={TILE} height={H}>
                        <path
                            d={ekgMain}
                            fill="none"
                            stroke="rgba(245,242,238,0.66)"
                            strokeWidth="2.1"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    </pattern>

                    {/* Shimmer: near-white mid-glow */}
                    <pattern id={id('sm')} patternUnits="userSpaceOnUse" width={TILE} height={H}>
                        <path
                            d={ekgMain}
                            fill="none"
                            stroke="rgba(250,248,245,0.39)"
                            strokeWidth="6.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    </pattern>

                    {/* Shimmer: white ultra-halo */}
                    <pattern id={id('su')} patternUnits="userSpaceOnUse" width={TILE} height={H}>
                        <path
                            d={ekgMain}
                            fill="none"
                            stroke="rgba(255,255,255,0.21)"
                            strokeWidth="14"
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
                            stroke="rgba(240,236,230,0.34)"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    </pattern>

                    {/* Tail fade gradient — for masking the trailing EKG line */}
                    <linearGradient id={id('tf')} x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0" stopColor="white" stopOpacity="0" />
                        <stop offset="0.6" stopColor="white" stopOpacity="0.5" />
                        <stop offset="1" stopColor="white" stopOpacity="1" />
                    </linearGradient>
                    <mask id={id('tm')} maskContentUnits="objectBoundingBox">
                        <rect x="0" y="0" width="1" height="1" fill={`url(#${id('tf')})`} />
                    </mask>

                    {/* Hidden measurement path for dot tracking */}
                    <path ref={pathRef} d={ekgMain} fill="none" stroke="none" />

                    {/* Shimmer mask */}
                    <mask id={id('mk')}>
                        <rect x="0" y="0" width={W} height={H} fill="black" />
                        {!prefersReducedMotion && (
                            <rect
                                ref={maskRectRef}
                                x={-SHIMMER}
                                y="0"
                                width={SHIMMER}
                                height={H}
                                fill={`url(#${id('sg')})`}
                                rx="3"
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

                {/* ── Three-layer shimmer stack (off-white → white) ── */}
                {!prefersReducedMotion && (
                    <g mask={`url(#${id('mk')})`}>
                        {/* Layer A — white ultra halo */}
                        <g filter={`url(#${id('gbg')})`}>
                            <rect x="0" y="0" width={W} height={H} fill={`url(#${id('su')})`} />
                        </g>
                        {/* Layer B — near-white mid glow */}
                        <g filter={`url(#${id('gmd')})`}>
                            <rect x="0" y="0" width={W} height={H} fill={`url(#${id('sm')})`} />
                        </g>
                        {/* Layer C — off-white sharp core */}
                        <g filter={`url(#${id('glo')})`}>
                            <rect x="0" y="0" width={W} height={H} fill={`url(#${id('sc')})`} />
                        </g>
                        {/* Ref lead lit by same shimmer */}
                        <g filter={`url(#${id('gmd')})`} opacity="0.32">
                            <rect x="0" y="0" width={W} height={H} fill={`url(#${id('rs')})`} />
                        </g>
                    </g>
                )}

                {/* Trailing EKG tail — gold/beige fading line */}
                {!prefersReducedMotion && (
                    <polyline
                        ref={tailRef}
                        points=""
                        fill="none"
                        stroke="rgba(206,162,119,0.55)"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        mask={`url(#${id('tm')})`}
                        style={{
                            filter: 'drop-shadow(0 0 2px rgba(206,162,119,0.3))',
                        }}
                    />
                )}

                {/* Tracking dot — gold/beige with subtle warm corona */}
                {!prefersReducedMotion && (
                    <circle
                        ref={dotRef}
                        cx={-SHIMMER}
                        cy={BL}
                        r="2.6"
                        fill="rgba(206,162,119,0.92)"
                        style={{
                            filter: 'drop-shadow(0 0 3px rgba(206,162,119,0.7)) drop-shadow(0 0 6px rgba(206,162,119,0.35))',
                        }}
                    />
                )}
            </motion.svg>
        </div>
    );
});

HeartbeatSeparator.displayName = 'HeartbeatSeparator';
export default HeartbeatSeparator;
