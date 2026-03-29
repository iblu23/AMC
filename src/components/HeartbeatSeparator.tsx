'use client';

import { memo, useId, useRef, useEffect, useCallback } from 'react';
import { motion, useInView, useReducedMotion } from 'framer-motion';
import { usePerformanceMode } from '../hooks/useReducedMotion';

/* ── Module-level constants (hoisted for V8 optimization) ── */
const VW = 1400;
const VH = 60;
const BL = 34;
const TILE = 200;
const TAU = Math.PI * 2;
const MAX_POINTS = 4200;

/* ── Hardware capability detection (cached singleton) ── */
interface HwCaps {
    tier: 'ultra' | 'high' | 'standard' | 'low';
    maxDpr: number;
}

let _hwCaps: HwCaps | null = null;

function detectHardware(): HwCaps {
    if (_hwCaps) return _hwCaps;
    if (typeof window === 'undefined') {
        _hwCaps = { tier: 'standard', maxDpr: 2 };
        return _hwCaps;
    }
    const dpr = window.devicePixelRatio || 1;
    const cores = navigator.hardwareConcurrency || 4;

    let tier: HwCaps['tier'];
    let maxDpr: number;

    if (cores >= 8 && dpr >= 2) {
        tier = 'ultra';
        maxDpr = 3;
    } else if (cores >= 6 && dpr >= 1.5) {
        tier = 'high';
        maxDpr = 2.5;
    } else if (cores < 4) {
        tier = 'low';
        maxDpr = 1.5;
    } else {
        tier = 'standard';
        maxDpr = 2;
    }

    _hwCaps = { tier, maxDpr };
    return _hwCaps;
}

/**
 * HeartbeatSeparator — Hospital-grade single-lead EKG monitor separator.
 *
 * GPU-accelerated canvas renderer with hardware-adaptive quality tiers.
 *
 * Performance architecture:
 * - Float32Array point buffer — zero GC allocation in render loop
 * - Path2D batch rendering — GPU-cached stroke paths
 * - Desynchronized canvas — compositor presents frames independently
 * - Hardware capability detection — adaptive DPR + quality tier
 * - Compositor layer promotion — will-change + translateZ(0)
 * - Frame-skip during pauses — zero unnecessary draw calls
 *
 * Tiers (auto-detected):
 *   ultra   — Enhanced phosphor glow + fine QRS + uncapped DPR (high-end)
 *   full    — Phosphor glow + respiratory wander + QRS pulse + BPM-driven speed
 *   reduced — Core trace only (no glow, no wander)
 *   mobile  — Core trace only (no glow)
 *   static  — Frozen SVG waveform, no animation
 */
const HeartbeatSeparator = memo(() => {
    const uid = useId();
    const ref = useRef<HTMLDivElement>(null);
    const innerRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const isInView = useInView(ref, { once: true, amount: 0.3 });
    const prefersReducedMotion = useReducedMotion();
    const { shouldReduceAnimations, isLowPower, isMobilePremium } = usePerformanceMode();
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

    /* ── Static PQRST path for frozen fallback ── */
    const staticEkgPath = [
        `M0,${BL}`,
        `L30,${BL}`,
        `C32,${BL} 34,${BL - 1} 36,${BL - 3}`,
        `C38,${BL - 6} 41,${BL - 9} 44,${BL - 9}`,
        `C47,${BL - 9} 50,${BL - 6} 52,${BL - 3}`,
        `C54,${BL - 1} 56,${BL} 58,${BL}`,
        `L70,${BL}`,
        `L71,${BL + 1}`,
        `L72,${BL + 4}`,
        `L74,${BL - 18}`,
        `L75,${BL - 30}`,
        `L76,${BL - 18}`,
        `L78,${BL + 13}`,
        `C79,${BL + 9} 80,${BL + 3} 81,${BL}`,
        `L91,${BL - 1}`,
        `C93,${BL - 2} 96,${BL - 6} 99,${BL - 10}`,
        `C102,${BL - 14} 105,${BL - 16} 108,${BL - 16}`,
        `C111,${BL - 16} 113,${BL - 14} 115,${BL - 10}`,
        `C117,${BL - 5} 119,${BL - 1} 121,${BL}`,
        `L130,${BL}`,
        `C131,${BL} 132,${BL - 1} 133,${BL - 2.5}`,
        `C134,${BL - 3} 135,${BL - 2.5} 136,${BL - 1}`,
        `C137,${BL} 138,${BL} 139,${BL}`,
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

    /* ── Canvas-based sweep animation ── */
    useEffect(() => {
        if (isStatic || !isInView) return;
        const canvas = canvasRef.current;
        const container = ref.current;
        if (!canvas || !container) return;

        const ctx = canvas.getContext('2d', {
            alpha: true,
            desynchronized: true,
            willReadFrequently: false,
        });
        if (!ctx) return;

        const hw = detectHardware();

        /* ── Canvas sizing + adaptive DPR ── */
        let cw = 0;
        let ch = 0;
        let scaleX = 1;
        let scaleY = 1;
        let pathStale = true;

        const resize = () => {
            const rect = canvas.getBoundingClientRect();
            const dpr = Math.min(window.devicePixelRatio || 1, hw.maxDpr);
            cw = Math.round(rect.width * dpr);
            ch = Math.round(rect.height * dpr);
            canvas.width = cw;
            canvas.height = ch;
            scaleX = cw / VW;
            scaleY = ch / VH;
            pathStale = true;
        };
        resize();

        const ro = new ResizeObserver(resize);
        ro.observe(container);

        /* ── Per-beat variability parameters ── */
        type BeatParams = {
            pAmp: number;
            rAmp: number;
            sDepth: number;
            tAmp: number;
            qDepth: number;
            uAmp: number;
        };

        const generateBeatParams = (): BeatParams => ({
            pAmp: 9 + (Math.random() - 0.5) * 8,
            rAmp: 30 + (Math.random() - 0.5) * 4,
            sDepth: 13 + (Math.random() - 0.5) * 8,
            tAmp: 16 + (Math.random() - 0.5) * 10,
            qDepth: 4 + (Math.random() - 0.5) * 2.5,
            uAmp: 2.5 + (Math.random() - 0.5) * 2,
        });

        /* Returns Y displacement from baseline (negative = above, positive = below) */
        const beatY = (x: number, bp: BeatParams): number => {
            if (x < 30) return 0;
            if (x < 58) {
                const t = (x - 30) / 28;
                return -bp.pAmp * Math.sin(t * Math.PI);
            }
            if (x < 70) return 0;
            if (x < 72) {
                const t = (x - 70) / 2;
                return bp.qDepth * t;
            }
            if (x < 75) {
                const t = (x - 72) / 3;
                return bp.qDepth + (-bp.rAmp - bp.qDepth) * t;
            }
            if (x < 78) {
                const t = (x - 75) / 3;
                return -bp.rAmp + (bp.sDepth + bp.rAmp) * t;
            }
            if (x < 82) {
                const t = (x - 78) / 4;
                return bp.sDepth * (1 - t * t);
            }
            if (x < 92) return -1;
            if (x < 122) {
                const t = (x - 92) / 30;
                return -bp.tAmp * Math.sin(t * Math.PI);
            }
            if (x < 130) return 0;
            if (x < 140) {
                const t = (x - 130) / 10;
                return -bp.uAmp * Math.sin(t * Math.PI);
            }
            return 0;
        };

        /* ── Animation state ── */
        let rafId: number;
        let lastTs: number | null = null;
        let lastBpmUpdate = 0;
        const BPM_INTERVAL = isMobileTier ? 4800 : 3200;

        let penX = 0;
        let phase: 'drawing' | 'fading' | 'pausing' | 'resuming' = 'drawing';
        let phaseStart = 0;
        let traceOpacity = 1;
        let currentBeatParams = generateBeatParams();
        let currentBeatStartX = 0;
        let currentPauseMs = 180 + Math.random() * 120;

        /* ── Pre-allocated Float32Array point buffer (interleaved x,y virtual coords) ── */
        const ptBuf = new Float32Array(MAX_POINTS * 2);
        let ptLen = 0;
        let cachedPath: Path2D | null = null;

        const buildTracePath = (): Path2D => {
            if (!pathStale && cachedPath) return cachedPath;
            const p = new Path2D();
            if (ptLen >= 2) {
                p.moveTo(ptBuf[0] * scaleX, ptBuf[1] * scaleY);
                for (let i = 1; i < ptLen; i++) {
                    const idx = i * 2;
                    p.lineTo(ptBuf[idx] * scaleX, ptBuf[idx + 1] * scaleY);
                }
            }
            cachedPath = p;
            pathStale = false;
            return p;
        };

        const FADE_MS = 350;
        const RESUME_MS = 200;

        const fullTier = !isReduced && !isMobileTier;
        const ultraTier = fullTier && (hw.tier === 'ultra' || hw.tier === 'high');

        /* Respiratory wander: ~15 breaths/min, ±1.2 virtual px */
        const respiration = (ts: number): number =>
            fullTier ? Math.sin(ts * 0.001 * 0.25 * TAU) * 1.2 : 0;

        /* ── Draw the current frame ── */
        const draw = () => {
            ctx.clearRect(0, 0, cw, ch);
            if (ptLen < 2) return;

            const path = buildTracePath();
            const lineScale = (scaleX + scaleY) / 2;

            ctx.save();
            ctx.globalAlpha = traceOpacity;

            /* Phosphor glow layer — use scaleY only to prevent horizontal smearing on wide desktops */
            if (fullTier) {
                ctx.strokeStyle = 'rgba(134,104,119,0.22)';
                ctx.lineWidth = 2.5 * scaleY;
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
                if (ultraTier) {
                    ctx.shadowColor = 'rgba(134,104,119,0.45)';
                    ctx.shadowBlur = 4 * scaleY;
                } else {
                    ctx.shadowColor = 'rgba(134,104,119,0.35)';
                    ctx.shadowBlur = 2.5 * scaleY;
                }
                ctx.stroke(path);
                ctx.shadowColor = 'transparent';
                ctx.shadowBlur = 0;
            }

            /* Core trace */
            ctx.strokeStyle = 'rgba(134,104,119,0.95)';
            ctx.lineWidth = 1.4 * lineScale;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.stroke(path);

            /* Leading dot + QRS glow */
            if (phase === 'drawing' || phase === 'resuming') {
                const lastIdx = (ptLen - 1) * 2;
                const px = ptBuf[lastIdx] * scaleX;
                const py = ptBuf[lastIdx + 1] * scaleY;

                /* QRS-synchronized glow pulse */
                const localX = (((ptBuf[lastIdx] - currentBeatStartX) % TILE) + TILE) % TILE;
                const inQRS = localX >= 70 && localX <= 83;
                if (inQRS && !isReduced) {
                    const qrsMid = 76.5;
                    const qrsHalf = 6.5;
                    const intensity = 1 - Math.abs(localX - qrsMid) / qrsHalf;
                    ctx.beginPath();
                    ctx.arc(px, py, (3 + intensity * 7) * lineScale, 0, TAU);
                    ctx.fillStyle = `rgba(134,104,119,${(0.1 + intensity * 0.35).toFixed(2)})`;
                    ctx.fill();
                }

                /* Dot */
                ctx.beginPath();
                ctx.arc(px, py, 2.5 * lineScale, 0, TAU);
                ctx.fillStyle = 'rgba(134,104,119,0.96)';
                ctx.fill();
            }

            ctx.restore();
        };

        /* ── Advance pen and generate waveform points ── */
        const advancePen = (dt: number, ts: number) => {
            const pxPerSec = (TILE * bpmValueRef.current) / 60;
            const advance = pxPerSec * dt;
            const newPenX = Math.min(penX + advance, VW);
            const resp = respiration(ts);

            let vx = Math.ceil(penX);
            while (vx <= newPenX) {
                let beatLocalX = (((vx - currentBeatStartX) % TILE) + TILE) % TILE;

                /* Beat boundary — generate fresh per-beat params */
                if (beatLocalX < 2 && vx > currentBeatStartX + TILE * 0.5) {
                    currentBeatParams = generateBeatParams();
                    currentBeatStartX = vx - beatLocalX;
                    beatLocalX = 0;
                }

                const yOff = beatY(beatLocalX, currentBeatParams);
                if (ptLen < MAX_POINTS) {
                    const idx = ptLen * 2;
                    ptBuf[idx] = vx;
                    ptBuf[idx + 1] = BL + yOff + resp;
                    ptLen++;
                    pathStale = true;
                }

                /* Finer step in QRS region for sharp spike detail */
                const inQRS = beatLocalX >= 68 && beatLocalX <= 84;
                vx += inQRS && !isMobileTier ? 0.5 : isMobileTier ? 2 : 1;
            }

            penX = newPenX;
        };

        /* ── RAF tick ── */
        const tick = (ts: number) => {
            if (lastTs === null) {
                lastTs = ts;
                lastBpmUpdate = ts;
                phaseStart = ts;
            }
            const dt = Math.min((ts - lastTs) / 1000, 0.05);
            lastTs = ts;

            /* BPM drift */
            if (ts - lastBpmUpdate >= BPM_INTERVAL) {
                lastBpmUpdate = ts;
                driftBpm();
            }

            switch (phase) {
                case 'drawing': {
                    advancePen(dt, ts);
                    traceOpacity = 1;
                    if (penX >= VW) {
                        phase = 'fading';
                        phaseStart = ts;
                    }
                    break;
                }
                case 'fading': {
                    const elapsed = ts - phaseStart;
                    traceOpacity = Math.max(0, 1 - elapsed / FADE_MS);
                    if (elapsed >= FADE_MS) {
                        phase = 'pausing';
                        phaseStart = ts;
                        ptLen = 0;
                        pathStale = true;
                        cachedPath = null;
                        traceOpacity = 0;
                    }
                    break;
                }
                case 'pausing': {
                    /* Skip draw entirely — nothing visible */
                    if (ts - phaseStart >= currentPauseMs) {
                        phase = 'resuming';
                        phaseStart = ts;
                        penX = 0;
                        currentBeatStartX = 0;
                        currentBeatParams = generateBeatParams();
                        currentPauseMs = 180 + Math.random() * 120;
                    }
                    rafId = requestAnimationFrame(tick);
                    return;
                }
                case 'resuming': {
                    const elapsed = ts - phaseStart;
                    traceOpacity = Math.min(1, elapsed / RESUME_MS);
                    advancePen(dt, ts);
                    if (elapsed >= RESUME_MS) {
                        phase = 'drawing';
                    }
                    break;
                }
            }

            draw();
            rafId = requestAnimationFrame(tick);
        };

        rafId = requestAnimationFrame(tick);
        return () => {
            cancelAnimationFrame(rafId);
            ro.disconnect();
        };
    }, [isInView, isStatic, isReduced, isMobileTier, driftBpm]);

    return (
        <div
            ref={ref}
            className="relative w-full select-none pointer-events-none"
            aria-hidden="true"
            style={{ height: '7rem', overflow: 'visible' }}
        >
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

            {/* EKG strip — narrowed within container */}
            <div
                ref={innerRef}
                className="absolute left-0 right-0"
                style={{
                    height: '6rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    overflow: 'visible',
                }}
            >
                {/* ① EKG paper grid + dashed baseline */}
                <svg
                    className="absolute inset-0 w-full h-full"
                    viewBox={`0 0 ${VW} ${VH}`}
                    preserveAspectRatio="none"
                >
                    <defs>
                        <pattern
                            id={id('gsm')}
                            patternUnits="userSpaceOnUse"
                            width="10"
                            height="10"
                        >
                            <path
                                d="M10,0 L0,0 0,10"
                                fill="none"
                                stroke="rgba(80,50,70,0.10)"
                                strokeWidth="0.5"
                            />
                        </pattern>
                        <pattern
                            id={id('glg')}
                            patternUnits="userSpaceOnUse"
                            width="50"
                            height="50"
                        >
                            <rect width="50" height="50" fill={`url(#${id('gsm')})`} />
                            <path
                                d="M50,0 L0,0 0,50"
                                fill="none"
                                stroke="rgba(80,50,70,0.18)"
                                strokeWidth="0.8"
                            />
                        </pattern>
                    </defs>
                    <rect width={VW} height={VH} fill={`url(#${id('glg')})`} />
                    <line
                        x1="0"
                        y1={BL}
                        x2={VW}
                        y2={BL}
                        stroke="rgba(80,60,50,0.10)"
                        strokeWidth="0.6"
                        strokeDasharray="3 6"
                    />
                </svg>

                {/* ④ Animated canvas waveform */}
                {!isStatic && (
                    <motion.canvas
                        ref={canvasRef}
                        className="absolute w-full"
                        style={{
                            willChange: 'transform',
                            transform: 'translateZ(0)',
                            top: '-1rem',
                            bottom: '-1rem',
                            height: 'calc(100% + 2rem)',
                        }}
                        initial={{ opacity: 0 }}
                        animate={isInView ? { opacity: 1 } : { opacity: 0 }}
                        transition={{ duration: 1.3, ease: 'easeOut' }}
                    />
                )}

                {/* ⑤ Static SVG fallback (frozen waveform) */}
                {isStatic && (
                    <svg
                        className="absolute w-full overflow-visible"
                        style={{ top: '-1rem', bottom: '-1rem', height: `calc(100% + 2rem)` }}
                        viewBox={`0 0 ${VW} ${VH}`}
                        preserveAspectRatio="none"
                    >
                        <defs>
                            <pattern
                                id={id('core')}
                                patternUnits="userSpaceOnUse"
                                width={TILE}
                                height={VH}
                            >
                                <path
                                    d={staticEkgPath}
                                    fill="none"
                                    stroke="rgba(134,104,119,0.95)"
                                    strokeWidth="1.4"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                />
                            </pattern>
                        </defs>
                        <rect x="0" y="0" width={VW} height={VH} fill={`url(#${id('core')})`} />
                    </svg>
                )}
            </div>
        </div>
    );
});

HeartbeatSeparator.displayName = 'HeartbeatSeparator';
export default HeartbeatSeparator;
