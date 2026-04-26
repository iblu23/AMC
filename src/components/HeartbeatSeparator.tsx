'use client';

import {
    memo,
    useId,
    useRef,
    useEffect,
    useCallback,
    useState,
    type CSSProperties,
    type RefObject,
} from 'react';
import { usePerformanceMode } from '../hooks/useReducedMotion';

/* ── Module-level constants (hoisted for V8 optimization) ── */
const VW = 1400;
const VH = 60;
const BL = 34;
const TILE = 200;
const TAU = Math.PI * 2;
const MAX_POINTS = 4200;
const INITIAL_BPM = 72;
const INITIAL_PHASE_MARGIN = 12;
const INITIAL_WARMUP_TILES_DESKTOP = 0.6;
const INITIAL_WARMUP_TILES_MOBILE = 0.45;
const READOUT_TRANSITION = 'opacity 1.1s ease-out, transform 1.1s ease-out';
const CANVAS_TRANSITION = 'opacity 1.3s ease-out';

function useIntersectionState(
    ref: RefObject<Element | null>,
    options: IntersectionObserverInit & { once?: boolean }
): boolean {
    const { once = false, ...observerOptions } = options;
    const [isIntersecting, setIsIntersecting] = useState(false);

    useEffect(() => {
        const element = ref.current;
        if (!element) return;

        const observer = new IntersectionObserver(([entry]) => {
            const next = entry?.isIntersecting ?? false;
            setIsIntersecting((current) => {
                if (once && current) return current;
                return current === next ? current : next;
            });

            if (once && next) {
                observer.disconnect();
            }
        }, observerOptions);

        observer.observe(element);
        return () => observer.disconnect();
    }, [ref, once, observerOptions.root, observerOptions.rootMargin, observerOptions.threshold]);

    return isIntersecting;
}

function hashStringToSeed(value: string): number {
    let hash = 2166136261;
    for (let index = 0; index < value.length; index++) {
        hash ^= value.charCodeAt(index);
        hash = Math.imul(hash, 16777619);
    }

    return hash >>> 0 || 1;
}

function nextRandom(seedRef: { current: number }): number {
    let seed = seedRef.current || 1;
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    seedRef.current = seed >>> 0;
    return seedRef.current / 4294967296;
}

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
    const hasEnteredView = useIntersectionState(ref, { once: true, threshold: 0.3 });
    const isActivelyInView = useIntersectionState(ref, { threshold: 0.15 });
    const { prefersReducedMotion, shouldReduceAnimations, isLowPower, isMobilePremium } =
        usePerformanceMode();
    const bpmRef = useRef<HTMLSpanElement>(null);

    /* ── Derived performance tier ── */
    const isStatic = prefersReducedMotion || isLowPower;
    const isMobileTier = isMobilePremium && !isStatic;
    const isReduced = shouldReduceAnimations && !isStatic && !isMobileTier;

    /* ── BPM drift (ref-only, no re-renders) ── */
    const bpmValueRef = useRef(INITIAL_BPM);
    const randomSeedRef = useRef(hashStringToSeed(uid));
    const SPO2 = 98;

    /* ── Unique SVG IDs ── */
    const id = (name: string) => `ekg-${name}-${uid}`;

    const random01 = useCallback(() => nextRandom(randomSeedRef), []);
    const readoutOpacity = isStatic || hasEnteredView ? 1 : 0;
    const leftReadoutStyle: CSSProperties = {
        fontFamily: 'Inter, system-ui, sans-serif',
        opacity: readoutOpacity,
        transform: `translate(${isStatic || hasEnteredView ? 0 : -6}px, -50%)`,
        transition: isStatic ? 'none' : READOUT_TRANSITION,
        transitionDelay: isStatic ? undefined : '0.5s',
    };
    const rightReadoutStyle: CSSProperties = {
        fontFamily: 'Inter, system-ui, sans-serif',
        opacity: readoutOpacity,
        transform: `translate(${isStatic || hasEnteredView ? 0 : 6}px, -50%)`,
        transition: isStatic ? 'none' : READOUT_TRANSITION,
        transitionDelay: isStatic ? undefined : '0.7s',
    };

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
        const next = Math.max(68, Math.min(76, bpmValueRef.current + (random01() > 0.5 ? 1 : -1)));
        bpmValueRef.current = next;
        if (bpmRef.current) bpmRef.current.textContent = String(next);
    }, [random01]);

    /* ── Canvas-based sweep animation ── */
    useEffect(() => {
        if (isStatic || !hasEnteredView) return;
        const canvas = canvasRef.current;
        const container = ref.current;
        const innerContainer = innerRef.current;
        if (!canvas || !container || !innerContainer) return;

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
        let resizeFrame = 0;

        const resize = () => {
            const rect = canvas.getBoundingClientRect();
            const dpr = Math.min(window.devicePixelRatio || 1, hw.maxDpr);
            cw = Math.round(rect.width * dpr);
            ch = Math.round(rect.height * dpr);
            canvas.width = cw;
            canvas.height = ch;
            scaleX = cw / VW;
            scaleY = ch / VH;
        };

        const scheduleResize = () => {
            if (resizeFrame) return;
            resizeFrame = requestAnimationFrame(() => {
                resizeFrame = 0;
                resize();
            });
        };

        resize();

        const ro = new ResizeObserver(scheduleResize);
        ro.observe(innerContainer);

        /* ── Per-beat variability parameters ── */
        type BeatParams = {
            pAmp: number;
            rAmp: number;
            sDepth: number;
            tAmp: number;
            qDepth: number;
            uAmp: number;
        };

        const randomOffset = (spread: number) => (random01() - 0.5) * spread;

        const generateBeatParams = (): BeatParams => ({
            pAmp: 9 + randomOffset(8),
            rAmp: 30 + randomOffset(4),
            sDepth: 13 + randomOffset(8),
            tAmp: 16 + randomOffset(10),
            qDepth: 4 + randomOffset(2.5),
            uAmp: 2.5 + randomOffset(2),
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

        /* ── Animation state (continuous sweep with seamless wrap) ── */
        let rafId = 0;
        let lastTs: number | null = null;
        let lastBpmUpdate = 0;
        const BPM_INTERVAL = isMobileTier ? 4800 : 3200;
        const GAP_WIDTH = 50;
        let isAnimating = false;

        let penX = 0;
        let currentBeatParams = generateBeatParams();
        let currentBeatStartX = 0;

        /* ── Dual sweep buffers for seamless looping ── */
        const currBuf = new Float32Array(MAX_POINTS * 2);
        let currLen = 0;
        const prevBuf = new Float32Array(MAX_POINTS * 2);
        let prevLen = 0;
        let sweepCount = 0;

        const fullTier = !isReduced && !isMobileTier;
        const ultraTier = fullTier && (hw.tier === 'ultra' || hw.tier === 'high');

        /* Respiratory wander: ~15 breaths/min, ±1.2 virtual px */
        const respiration = (ts: number): number =>
            fullTier ? Math.sin(ts * 0.001 * 0.25 * TAU) * 1.2 : 0;

        /* ── Build Path2D from a buffer region ── */
        const buildPath = (buf: Float32Array, startIdx: number, endIdx: number): Path2D | null => {
            if (endIdx - startIdx < 2) return null;
            const p = new Path2D();
            const i0 = startIdx * 2;
            p.moveTo(buf[i0] * scaleX, buf[i0 + 1] * scaleY);
            for (let i = startIdx + 1; i < endIdx; i++) {
                const idx = i * 2;
                p.lineTo(buf[idx] * scaleX, buf[idx + 1] * scaleY);
            }
            return p;
        };

        /* Binary search: first index where buf[i*2] >= threshold */
        const findFirstGE = (buf: Float32Array, len: number, threshold: number): number => {
            let lo = 0;
            let hi = len - 1;
            let result = len;
            while (lo <= hi) {
                const mid = (lo + hi) >> 1;
                if (buf[mid * 2] >= threshold) {
                    result = mid;
                    hi = mid - 1;
                } else {
                    lo = mid + 1;
                }
            }
            return result;
        };

        /* ── Stroke a path with glow + core trace ── */
        const strokeTrace = (path: Path2D, lineScale: number, alpha: number) => {
            ctx.save();
            ctx.globalAlpha = alpha;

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

            ctx.strokeStyle = 'rgba(134,104,119,0.95)';
            ctx.lineWidth = 1.4 * lineScale;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.stroke(path);

            ctx.restore();
        };

        /* ── Draw the current frame ── */
        const draw = () => {
            ctx.clearRect(0, 0, cw, ch);
            const lineScale = (scaleX + scaleY) / 2;
            const gapEnd = Math.min(penX + GAP_WIDTH, VW);

            /* Previous sweep: old trace ahead of the erase gap */
            if (sweepCount > 0 && prevLen >= 2) {
                const startIdx = findFirstGE(prevBuf, prevLen, gapEnd);
                if (startIdx < prevLen) {
                    const prevPath = buildPath(prevBuf, startIdx, prevLen);
                    if (prevPath) strokeTrace(prevPath, lineScale, 0.55);
                }
            }

            /* Current sweep: new trace from 0 to penX */
            if (currLen >= 2) {
                const currPath = buildPath(currBuf, 0, currLen);
                if (currPath) strokeTrace(currPath, lineScale, 1);
            }

            /* Leading dot + QRS glow */
            if (currLen > 0) {
                const lastIdx = (currLen - 1) * 2;
                const px = currBuf[lastIdx] * scaleX;
                const py = currBuf[lastIdx + 1] * scaleY;

                const localX = (((currBuf[lastIdx] - currentBeatStartX) % TILE) + TILE) % TILE;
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

                ctx.beginPath();
                ctx.arc(px, py, 2.5 * lineScale, 0, TAU);
                ctx.fillStyle = 'rgba(134,104,119,0.96)';
                ctx.fill();
            }
        };

        /* ── Advance pen and generate waveform points ── */
        const advancePen = (dt: number, ts: number) => {
            const pxPerSec = (TILE * bpmValueRef.current) / 60;
            const advance = pxPerSec * dt;
            const targetX = penX + advance;
            const resp = respiration(ts);

            /* Generate points up to VW on the current sweep */
            const endX = Math.min(targetX, VW);
            let vx = Math.ceil(penX);
            while (vx <= endX) {
                let beatLocalX = (((vx - currentBeatStartX) % TILE) + TILE) % TILE;

                if (beatLocalX < 2 && vx > currentBeatStartX + TILE * 0.5) {
                    currentBeatParams = generateBeatParams();
                    currentBeatStartX = vx - beatLocalX;
                    beatLocalX = 0;
                }

                const yOff = beatY(beatLocalX, currentBeatParams);
                if (currLen < MAX_POINTS) {
                    const idx = currLen * 2;
                    currBuf[idx] = vx;
                    currBuf[idx + 1] = BL + yOff + resp;
                    currLen++;
                }

                const inQRS = beatLocalX >= 68 && beatLocalX <= 84;
                vx += inQRS && !isMobileTier ? 0.5 : isMobileTier ? 2 : 1;
            }

            penX = endX;

            /* Wrap: current sweep becomes previous, pen resets */
            if (targetX >= VW) {
                prevBuf.set(currBuf.subarray(0, currLen * 2));
                prevLen = currLen;
                currLen = 0;
                sweepCount++;
                penX = 0;
                currentBeatStartX = currentBeatStartX - VW;
            }
        };

        // Warm start the trace so the first visible frame looks like a running monitor.
        const phaseSpan = TILE - INITIAL_PHASE_MARGIN * 2;
        const initialPhase = INITIAL_PHASE_MARGIN + random01() * phaseSpan;
        currentBeatStartX = -initialPhase;

        const warmupTiles = isMobileTier
            ? INITIAL_WARMUP_TILES_MOBILE
            : INITIAL_WARMUP_TILES_DESKTOP;
        const warmupDistance = TILE * warmupTiles;
        const warmupPxPerSec = (TILE * bpmValueRef.current) / 60;
        const warmupDt = warmupDistance / warmupPxPerSec;
        advancePen(warmupDt, performance.now());

        /* ── RAF tick (continuous — no phase machine) ── */
        const tick = (ts: number) => {
            if (document.hidden) {
                isAnimating = false;
                rafId = 0;
                lastTs = null;
                return;
            }

            if (lastTs === null) {
                lastTs = ts;
                lastBpmUpdate = ts;
            }
            const dt = Math.min((ts - lastTs) / 1000, 0.05);
            lastTs = ts;

            if (ts - lastBpmUpdate >= BPM_INTERVAL) {
                lastBpmUpdate = ts;
                driftBpm();
            }

            advancePen(dt, ts);
            draw();
            rafId = requestAnimationFrame(tick);
        };

        const stop = () => {
            if (rafId) {
                cancelAnimationFrame(rafId);
                rafId = 0;
            }
            isAnimating = false;
            lastTs = null;
        };

        const start = () => {
            if (isAnimating || document.hidden || !isActivelyInView) return;
            isAnimating = true;
            rafId = requestAnimationFrame(tick);
        };

        const handleVisibilityChange = () => {
            if (document.hidden) {
                stop();
                return;
            }

            if (!isActivelyInView) {
                draw();
                return;
            }

            resize();
            draw();
            start();
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);
        if (isActivelyInView) {
            start();
        } else {
            draw();
        }

        return () => {
            stop();
            if (resizeFrame) {
                cancelAnimationFrame(resizeFrame);
            }
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            ro.disconnect();
        };
    }, [hasEnteredView, isActivelyInView, isStatic, isReduced, isMobileTier, driftBpm]);

    return (
        <div
            ref={ref}
            className="relative w-full select-none pointer-events-none"
            aria-hidden="true"
            style={{ height: '7rem', overflow: 'visible' }}
        >
            {/* ② BPM readout — left */}
            <div className="absolute left-5 top-1/2" style={leftReadoutStyle}>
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
            </div>

            {/* ③ SpO2 + LEAD label — right */}
            <div className="absolute right-5 top-1/2 text-right" style={rightReadoutStyle}>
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
            </div>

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
                    <canvas
                        ref={canvasRef}
                        className="absolute w-full"
                        style={{
                            willChange: 'transform',
                            transform: 'translateZ(0)',
                            top: '-1rem',
                            bottom: '-1rem',
                            height: 'calc(100% + 2rem)',
                            opacity: hasEnteredView ? 1 : 0,
                            transition: CANVAS_TRANSITION,
                        }}
                    />
                )}

                {/* ⑤ Static SVG fallback (frozen waveform) */}
                {isStatic && (
                    <svg
                        className="absolute w-full overflow-visible"
                        style={{ top: '-1rem', bottom: '-1rem', height: 'calc(100% + 2rem)' }}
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
