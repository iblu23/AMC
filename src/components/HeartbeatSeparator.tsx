'use client';

import { memo, useId, useRef, useEffect, useCallback } from 'react';
import { motion, useInView, useReducedMotion } from 'framer-motion';
import { usePerformanceMode } from '../hooks/useReducedMotion';

/**
 * HeartbeatSeparator — Authentic single-lead EKG monitor separator.
 *
 * A continuous luminous champagne-gold trace sweeps left-to-right
 * replicating a bedside cardiac monitor with PQRST complex morphology.
 * A dark eraser gap precedes the sweep, revealing fresh trace behind
 * while keeping dim residual trace from the previous cycle visible.
 *
 * Tiers:
 *   full    — 3-layer glow + GPU filters + sweep + BPM drift
 *   reduced — Single glow layer, lightweight filter, sweep
 *   mobile  — 2-layer glow, compositor-friendly, sweep
 *   static  — Frozen luminous waveform, no animation
 */
const HeartbeatSeparator = memo(() => {
    const uid = useId();
    const ref = useRef<HTMLDivElement>(null);
    const isInView = useInView(ref, { once: true, amount: 0.3 });
    const prefersReducedMotion = useReducedMotion();
    const { shouldReduceAnimations, isLowPower, isMobilePremium } = usePerformanceMode();
    const pathRef = useRef<SVGPathElement>(null);
    const dotRef = useRef<SVGCircleElement>(null);
    const revealRef = useRef<SVGRectElement>(null);
    const eraserRef = useRef<SVGRectElement>(null);
    const bpmRef = useRef<HTMLSpanElement>(null);

    /* ── Derived performance tier ── */
    const isStatic = prefersReducedMotion || isLowPower;
    const isMobileTier = isMobilePremium && !isStatic;
    const isReduced = shouldReduceAnimations && !isStatic && !isMobileTier;

    /* ── BPM drift (ref-only, no re-renders) ── */
    const bpmValueRef = useRef(72);
    const SPO2 = 98;

    /* ── Unique SVG IDs ── */
    const id = (name: string) => `ekg-${name}-${uid}`;

    /* ── PQRST waveform (Lead II) — tile: 200×60, baseline y=34
     *
     * Anatomy:
     *  [flat lead-in] → P-wave (atrial depolarization) → PR segment →
     *  Q dip → R spike → S nadir → ST segment →
     *  T-wave (ventricular repolarization, asymmetric) → U-wave → [flat tail]
     *
     * QRS width ≈ 0.08s equivalent. T-wave broader & asymmetric
     * per Einthoven convention.                                      */
    const TILE = 200;
    const BL = 34;
    const ekgPath =
        /* iso lead-in */ `M0,${BL} L38,${BL} ` +
        /* P wave */ `C40,${BL} 42,${BL - 10} 45,${BL - 12} C48,${BL - 14} 51,${BL - 12} 54,${BL - 9} C57,${BL - 4} 59,${BL} 61,${BL} ` +
        /* PR segment */ `L70,${BL} ` +
        /* Q dip */ `L72,${BL + 4} ` +
        /* R spike */ `L75,${BL - 30} ` +
        /* S nadir */ `L78,${BL + 14} ` +
        /* S recovery */ `L81,${BL} ` +
        /* ST segment */ `L91,${BL - 1} ` +
        /* T wave */ `C93,${BL - 1} 96,${BL - 15} 100,${BL - 17} C104,${BL - 19} 108,${BL - 13} 112,${BL - 6} C115,${BL - 2} 117,${BL} 119,${BL} ` +
        /* U wave */ `C121,${BL} 122,${BL - 4} 124,${BL - 5} C126,${BL - 4} 127,${BL} 129,${BL} ` +
        /* iso tail */ `L${TILE},${BL}`;

    /* ── Timing & dimensions ── */
    const CYCLE = 8.64;
    const W = 1400;
    const H = 60;
    const ERASER_W = 32;

    /* ── BPM drift callback ── */
    const driftBpm = useCallback(() => {
        const next = Math.max(
            68,
            Math.min(76, bpmValueRef.current + (Math.random() > 0.5 ? 1 : -1))
        );
        bpmValueRef.current = next;
        if (bpmRef.current) bpmRef.current.textContent = String(next);
    }, []);

    /* ── Sweep animation loop ── */
    useEffect(() => {
        if (isStatic || !isInView) return;
        const path = pathRef.current;
        const dot = dotRef.current;
        const reveal = revealRef.current;
        const eraser = eraserRef.current;
        if (!path || !dot || !reveal || !eraser) return;

        /* Sample the waveform path to build x→y lookup */
        const numSamples = isMobileTier ? 400 : isReduced ? 500 : 2000;
        const totalLen = path.getTotalLength();
        const sampled: { x: number; y: number }[] = [];
        for (let i = 0; i <= numSamples; i++) {
            const pt = path.getPointAtLength((i / numSamples) * totalLen);
            sampled.push({ x: pt.x, y: pt.y });
        }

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

        const cycleMs = CYCLE * 1000;
        let rafId: number;
        let start: number | null = null;
        let lastBpmUpdate = 0;
        const BPM_INTERVAL = isMobileTier ? 4800 : 3200;

        const getY = (globalX: number): number => {
            if (globalX < 0 || globalX > W) return BL;
            const localX = ((globalX % TILE) + TILE) % TILE;
            const xi = Math.min(TILE, Math.max(0, Math.round(localX)));
            return lookup[xi];
        };

        const tick = (ts: number) => {
            if (start === null) start = ts;
            const progress = ((ts - start) % cycleMs) / cycleMs;
            const x = progress * W;
            const y = getY(x);

            /* Reveal mask: bright trace from 0 to sweep position */
            reveal.setAttribute('width', String(Math.max(0, x)));

            /* Eraser: dark gap ahead of sweep */
            eraser.setAttribute('x', String(x));
            eraser.setAttribute('width', String(Math.min(ERASER_W, W - x)));

            /* Leading dot tracks the waveform */
            dot.setAttribute('cx', String(x));
            dot.setAttribute('cy', String(y));

            /* BPM drift */
            if (ts - lastBpmUpdate >= BPM_INTERVAL) {
                lastBpmUpdate = ts;
                driftBpm();
            }

            rafId = requestAnimationFrame(tick);
        };

        rafId = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(rafId);
    }, [isInView, isStatic, isReduced, isMobileTier, driftBpm, CYCLE, W, TILE, BL, ERASER_W]);

    return (
        <div
            ref={ref}
            className="relative w-full select-none pointer-events-none"
            aria-hidden="true"
            style={{ height: '5rem' }}
        >
            {/* ① EKG paper grid */}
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
                            stroke="rgba(80,50,70,0.10)"
                            strokeWidth="0.5"
                        />
                    </pattern>
                    <pattern id={id('glg')} patternUnits="userSpaceOnUse" width="50" height="50">
                        <rect width="50" height="50" fill={`url(#${id('gsm')})`} />
                        <path
                            d="M50,0 L0,0 0,50"
                            fill="none"
                            stroke="rgba(80,50,70,0.18)"
                            strokeWidth="0.8"
                        />
                    </pattern>
                </defs>
                <rect width={W} height={H} fill={`url(#${id('glg')})`} />
            </svg>

            {/* ② BPM readout — left */}
            <motion.div
                className="absolute left-5 top-1/2 -translate-y-1/2"
                style={{ fontFamily: 'Inter, system-ui, sans-serif' }}
                initial={{ opacity: 0, x: -6 }}
                animate={isInView ? { opacity: 1, x: 0 } : { opacity: 0, x: -6 }}
                transition={{ duration: 1.1, delay: 0.5, ease: 'easeOut' }}
            >
                <div
                    style={{
                        color: 'rgba(134,104,119,0.65)',
                        fontSize: '0.5rem',
                        fontWeight: 500,
                        letterSpacing: '0.18em',
                        textTransform: 'uppercase' as const,
                        marginBottom: '2px',
                    }}
                >
                    HR BPM
                </div>
                <span
                    ref={bpmRef}
                    style={{
                        display: 'block',
                        color: 'rgba(134,104,119,0.95)',
                        fontSize: '1.05rem',
                        fontWeight: 600,
                        letterSpacing: '0.04em',
                        fontVariantNumeric: 'tabular-nums',
                    }}
                >
                    {bpmValueRef.current}
                </span>
            </motion.div>

            {/* ③ SpO2 + LEAD label — right */}
            <motion.div
                className="absolute right-5 top-1/2 -translate-y-1/2 text-right"
                style={{ fontFamily: 'Inter, system-ui, sans-serif' }}
                initial={{ opacity: 0, x: 6 }}
                animate={isInView ? { opacity: 1, x: 0 } : { opacity: 0, x: 6 }}
                transition={{ duration: 1.1, delay: 0.7, ease: 'easeOut' }}
            >
                <div
                    style={{
                        color: 'rgba(134,104,119,0.65)',
                        fontSize: '0.5rem',
                        fontWeight: 500,
                        letterSpacing: '0.18em',
                        textTransform: 'uppercase' as const,
                        marginBottom: '2px',
                    }}
                >
                    SpO₂ %
                </div>
                <div
                    style={{
                        color: 'rgba(134,104,119,0.95)',
                        fontSize: '1.05rem',
                        fontWeight: 600,
                        letterSpacing: '0.04em',
                    }}
                >
                    {SPO2}
                </div>
                <div
                    style={{
                        color: 'rgba(134,104,119,0.50)',
                        fontSize: '0.44rem',
                        fontWeight: 500,
                        letterSpacing: '0.22em',
                        textTransform: 'uppercase' as const,
                        marginTop: '3px',
                    }}
                >
                    LEAD II
                </div>
            </motion.div>

            {/* ⑤ Main waveform SVG */}
            <motion.svg
                className="absolute inset-0 w-full h-full overflow-visible"
                viewBox={`0 0 ${W} ${H}`}
                preserveAspectRatio="none"
                initial={{ opacity: 0 }}
                animate={isInView ? { opacity: 1 } : { opacity: 0 }}
                transition={{ duration: 1.3, ease: 'easeOut' }}
            >
                <defs>
                    {/* ── Waveform pattern — dusty mauve ── */}

                    {/* Core trace */}
                    <pattern id={id('core')} patternUnits="userSpaceOnUse" width={TILE} height={H}>
                        <path
                            d={ekgPath}
                            fill="none"
                            stroke="rgba(134,104,119,0.95)"
                            strokeWidth="1.4"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    </pattern>

                    {/* ── Eraser soft-edge gradient ── */}
                    <linearGradient
                        id={id('efade')}
                        gradientUnits="objectBoundingBox"
                        x1="0"
                        y1="0"
                        x2="1"
                        y2="0"
                    >
                        <stop offset="0" stopColor="black" />
                        <stop offset="0.6" stopColor="black" />
                        <stop offset="1" stopColor="rgb(48,48,48)" />
                    </linearGradient>

                    {/* ── Sweep mask ── */}
                    <mask id={id('sweep')}>
                        {/* Base: dim residual trace (~19% luminance) */}
                        <rect x="0" y="0" width={W} height={H} fill="rgb(48,48,48)" />
                        {/* Fresh trace at full brightness */}
                        {!isStatic && (
                            <rect ref={revealRef} x="0" y="0" width="0" height={H} fill="white" />
                        )}
                        {/* Eraser gap */}
                        {!isStatic && (
                            <rect
                                ref={eraserRef}
                                x="0"
                                y="0"
                                width={ERASER_W}
                                height={H}
                                fill={`url(#${id('efade')})`}
                            />
                        )}
                    </mask>

                    {/* Hidden path for y-sampling */}
                    <path ref={pathRef} d={ekgPath} fill="none" stroke="none" />
                </defs>

                {/* Dashed isoelectric baseline */}
                <line
                    x1="0"
                    y1={BL}
                    x2={W}
                    y2={BL}
                    stroke="rgba(80,60,50,0.10)"
                    strokeWidth="0.6"
                    strokeDasharray="3 6"
                />

                {/* ── Trace (all tiers use core pattern) ── */}
                {!isStatic ? (
                    <g mask={`url(#${id('sweep')})`}>
                        <rect x="0" y="0" width={W} height={H} fill={`url(#${id('core')})`} />
                    </g>
                ) : (
                    <rect x="0" y="0" width={W} height={H} fill={`url(#${id('core')})`} />
                )}

                {/* ── Leading sweep dot — luminous white-gold corona ── */}
                {!isStatic && (
                    <circle ref={dotRef} cx={0} cy={BL} r="3" fill="rgba(134,104,119,0.96)" />
                )}
            </motion.svg>
        </div>
    );
});

HeartbeatSeparator.displayName = 'HeartbeatSeparator';
export default HeartbeatSeparator;
