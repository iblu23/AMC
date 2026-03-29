'use client';

import { memo, useId, useRef, useEffect, useCallback } from 'react';
import { motion, useInView, useReducedMotion } from 'framer-motion';
import { usePerformanceMode } from '../hooks/useReducedMotion';

/**
 * HeartbeatSeparator — Hospital-grade single-lead EKG monitor separator.
 *
 * A continuous sweep trace replicates a real bedside cardiac monitor with
 * physiologically accurate PQRST complex morphology (Lead II, sinus rhythm).
 * Features phosphor-glow CRT aesthetic, respiratory baseline wander,
 * QRS-synchronized luminance pulses, and BPM-driven dynamic sweep speed.
 *
 * Tiers:
 *   full    — Phosphor glow + sweep + BPM-driven timing + respiratory wander + QRS pulse
 *   reduced — Core trace + sweep (no glow filter, no wander)
 *   mobile  — Core trace + sweep (no glow layer)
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
    const dotGlowRef = useRef<SVGCircleElement>(null);
    const revealRef = useRef<SVGRectElement>(null);
    const eraserRef = useRef<SVGRectElement>(null);
    const corePatternRef = useRef<SVGPatternElement>(null);
    const glowPatternRef = useRef<SVGPatternElement>(null);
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

    /* ── Dimensions & timing ── */
    const TILE = 200;
    const BL = 34;
    const W = 1400;
    const H = 60;
    const ERASER_W = 36;
    const BEATS_PER_SWEEP = W / TILE;
    const QRS_X_START = 70;
    const QRS_X_END = 83;

    /* ── Physiologically accurate PQRST waveform (Lead II, sinus rhythm) ──
     *
     * Tile: 200×60 px, baseline y = 34
     *
     * Normal resting sinus rhythm at 72 BPM:
     *  - Isoelectric lead-in (TP segment from prior beat)
     *  - P wave: smooth atrial depolarization dome (~9 px, ~80 ms equiv)
     *  - PR segment: isoelectric return (~120 ms equiv)
     *  - QRS complex (~80 ms equiv):
     *      Q: small negative deflection (~4 px below BL)
     *      R: tall narrow positive spike (~30 px above BL)
     *      S: negative deflection (~13 px below BL)
     *  - ST segment: slight elevation (~1 px, normal variant)
     *  - T wave: asymmetric repolarization (~16 px, gradual rise / steeper fall)
     *  - U wave: subtle positive deflection (~3 px)
     *  - TP segment: isoelectric tail to tile end
     *
     * QRS width ≈ 0.08 s equivalent. T wave broader & asymmetric
     * per Einthoven Lead II convention.
     */
    const ekgPath = [
        /* isoelectric lead-in */
        `M0,${BL}`,
        `L30,${BL}`,
        /* P wave — atrial depolarization (smooth dome) */
        `C32,${BL} 34,${BL - 1} 36,${BL - 3}`,
        `C38,${BL - 6} 41,${BL - 9} 44,${BL - 9}`,
        `C47,${BL - 9} 50,${BL - 6} 52,${BL - 3}`,
        `C54,${BL - 1} 56,${BL} 58,${BL}`,
        /* PR segment — isoelectric */
        `L70,${BL}`,
        /* Q dip — small negative deflection */
        `L71,${BL + 1}`,
        `L72,${BL + 4}`,
        /* R spike — sharp narrow upstroke / downstroke */
        `L74,${BL - 18}`,
        `L75,${BL - 30}`,
        `L76,${BL - 18}`,
        /* S nadir — quick descent past baseline */
        `L78,${BL + 13}`,
        /* S recovery — smooth return */
        `C79,${BL + 9} 80,${BL + 3} 81,${BL}`,
        /* ST segment — slight elevation (normal variant) */
        `L91,${BL - 1}`,
        /* T wave — asymmetric (gradual ascent, steeper descent) */
        `C93,${BL - 2} 96,${BL - 6} 99,${BL - 10}`,
        `C102,${BL - 14} 105,${BL - 16} 108,${BL - 16}`,
        `C111,${BL - 16} 113,${BL - 14} 115,${BL - 10}`,
        `C117,${BL - 5} 119,${BL - 1} 121,${BL}`,
        /* brief isoelectric */
        `L130,${BL}`,
        /* U wave — subtle positive deflection */
        `C131,${BL} 132,${BL - 1} 133,${BL - 2.5}`,
        `C134,${BL - 3} 135,${BL - 2.5} 136,${BL - 1}`,
        `C137,${BL} 138,${BL} 139,${BL}`,
        /* TP segment — isoelectric tail */
        `L${TILE},${BL}`,
    ].join(' ');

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
        const dotGlow = dotGlowRef.current;
        const reveal = revealRef.current;
        const eraser = eraserRef.current;
        if (!path || !dot || !reveal || !eraser) return;

        /* Build x→y lookup table from waveform path */
        const numSamples = isMobileTier ? 400 : isReduced ? 600 : 2000;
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

        let rafId: number;
        let lastTs: number | null = null;
        let sweepProgress = 0;
        let lastBpmUpdate = 0;
        const BPM_INTERVAL = isMobileTier ? 4800 : 3200;

        const getY = (globalX: number): number => {
            if (globalX < 0 || globalX > W) return BL;
            const localX = ((globalX % TILE) + TILE) % TILE;
            const xi = Math.min(TILE, Math.max(0, Math.round(localX)));
            return lookup[xi];
        };

        const tick = (ts: number) => {
            if (lastTs === null) {
                lastTs = ts;
                lastBpmUpdate = ts;
            }
            const dt = Math.min((ts - lastTs) / 1000, 0.05);
            lastTs = ts;

            /* Dynamic sweep speed tied to displayed BPM */
            const beatsPerSecond = bpmValueRef.current / 60;
            sweepProgress += (dt * beatsPerSecond) / BEATS_PER_SWEEP;
            if (sweepProgress >= 1) sweepProgress -= 1;

            const x = sweepProgress * W;

            /* Respiratory baseline wander — ~15 breaths/min, ±1.2 px */
            const fullTier = !isReduced && !isMobileTier;
            const respiratoryOffset = fullTier
                ? Math.sin(ts * 0.001 * 0.25 * Math.PI * 2) * 1.2
                : 0;

            const y = getY(x) + respiratoryOffset;

            /* Apply respiratory wander to trace patterns */
            if (fullTier) {
                const tf = `translate(0,${respiratoryOffset.toFixed(2)})`;
                corePatternRef.current?.setAttribute('patternTransform', tf);
                glowPatternRef.current?.setAttribute('patternTransform', tf);
            }

            /* Reveal mask: bright trace from 0 → sweep position */
            reveal.setAttribute('width', String(Math.max(0, x)));

            /* Eraser: soft gap ahead of sweep */
            eraser.setAttribute('x', String(x));
            eraser.setAttribute('width', String(Math.min(ERASER_W, W - x)));

            /* Leading dot tracks the waveform */
            dot.setAttribute('cx', String(x));
            dot.setAttribute('cy', String(y));

            /* QRS-synchronized glow pulse */
            if (dotGlow) {
                const lx = ((x % TILE) + TILE) % TILE;
                const qrsMid = (QRS_X_START + QRS_X_END) / 2;
                const qrsHalf = (QRS_X_END - QRS_X_START) / 2;
                const inQRS = lx >= QRS_X_START && lx <= QRS_X_END;
                const intensity = inQRS ? 1 - Math.abs(lx - qrsMid) / qrsHalf : 0;
                dotGlow.setAttribute('cx', String(x));
                dotGlow.setAttribute('cy', String(y));
                dotGlow.setAttribute('r', String(3 + intensity * 7));
                dotGlow.setAttribute('opacity', String(0.1 + intensity * 0.4));
            }

            /* BPM drift */
            if (ts - lastBpmUpdate >= BPM_INTERVAL) {
                lastBpmUpdate = ts;
                driftBpm();
            }

            rafId = requestAnimationFrame(tick);
        };

        rafId = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(rafId);
    }, [
        isInView,
        isStatic,
        isReduced,
        isMobileTier,
        driftBpm,
        BEATS_PER_SWEEP,
        W,
        TILE,
        BL,
        ERASER_W,
        QRS_X_START,
        QRS_X_END,
    ]);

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
                    {/* ── Phosphor glow filter (CRT monitor bloom) ── */}
                    {!isStatic && !isMobileTier && (
                        <filter id={id('phosphor')} x="-5%" y="-40%" width="110%" height="180%">
                            <feGaussianBlur in="SourceGraphic" stdDeviation="1.5 2.5" />
                        </filter>
                    )}

                    {/* ── Core trace pattern ── */}
                    <pattern
                        ref={corePatternRef}
                        id={id('core')}
                        patternUnits="userSpaceOnUse"
                        width={TILE}
                        height={H}
                    >
                        <path
                            d={ekgPath}
                            fill="none"
                            stroke="rgba(134,104,119,0.95)"
                            strokeWidth="1.4"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    </pattern>

                    {/* ── Phosphor glow trace pattern — wider, softer ── */}
                    {!isStatic && !isMobileTier && (
                        <pattern
                            ref={glowPatternRef}
                            id={id('glow')}
                            patternUnits="userSpaceOnUse"
                            width={TILE}
                            height={H}
                        >
                            <path
                                d={ekgPath}
                                fill="none"
                                stroke="rgba(134,104,119,0.25)"
                                strokeWidth="4.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            />
                        </pattern>
                    )}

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
                        <stop offset="0.5" stopColor="black" />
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

                {/* ── Trace layers ── */}
                {!isStatic ? (
                    <g mask={`url(#${id('sweep')})`}>
                        {/* Phosphor glow layer (behind core trace) */}
                        {!isMobileTier && (
                            <rect
                                x="0"
                                y="0"
                                width={W}
                                height={H}
                                fill={`url(#${id('glow')})`}
                                {...(!isReduced ? { filter: `url(#${id('phosphor')})` } : {})}
                            />
                        )}
                        {/* Core trace */}
                        <rect x="0" y="0" width={W} height={H} fill={`url(#${id('core')})`} />
                    </g>
                ) : (
                    <rect x="0" y="0" width={W} height={H} fill={`url(#${id('core')})`} />
                )}

                {/* ── QRS-synchronized glow halo (behind dot) ── */}
                {!isStatic && (
                    <circle
                        ref={dotGlowRef}
                        cx={0}
                        cy={BL}
                        r="3"
                        fill="rgba(134,104,119,0.10)"
                        opacity="0.1"
                    />
                )}

                {/* ── Leading sweep dot ── */}
                {!isStatic && (
                    <circle ref={dotRef} cx={0} cy={BL} r="2.5" fill="rgba(134,104,119,0.96)" />
                )}
            </motion.svg>
        </div>
    );
});

HeartbeatSeparator.displayName = 'HeartbeatSeparator';
export default HeartbeatSeparator;
