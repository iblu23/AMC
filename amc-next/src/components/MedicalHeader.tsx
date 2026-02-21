'use client';

import { motion } from 'framer-motion';
import { memo, useMemo } from 'react';

/* ─── Bokeh orb data (deterministic, no Math.random in render) ─── */
const BOKEH_ORBS = [
    { left: '8%',  top: '12%', w: 220, h: 200, color: 'rgba(224, 208, 245, 0.30)', blur: 60, dur: 14, dx: 25,  dy: -18 },
    { left: '68%', top: '8%',  w: 280, h: 240, color: 'rgba(245, 230, 211, 0.25)', blur: 70, dur: 18, dx: -35, dy: 20  },
    { left: '35%', top: '55%', w: 260, h: 230, color: 'rgba(212, 184, 230, 0.22)', blur: 65, dur: 16, dx: 20,  dy: -25 },
    { left: '78%', top: '60%', w: 200, h: 180, color: 'rgba(250, 236, 216, 0.28)', blur: 55, dur: 12, dx: -20, dy: 15  },
    { left: '18%', top: '72%', w: 240, h: 210, color: 'rgba(232, 213, 242, 0.24)', blur: 60, dur: 15, dx: 30,  dy: -12 },
    { left: '50%', top: '25%', w: 300, h: 260, color: 'rgba(248, 232, 220, 0.18)', blur: 80, dur: 20, dx: -15, dy: 22  },
    { left: '5%',  top: '40%', w: 180, h: 160, color: 'rgba(220, 200, 240, 0.20)', blur: 50, dur: 11, dx: 18,  dy: -10 },
    { left: '88%', top: '35%', w: 160, h: 150, color: 'rgba(245, 225, 205, 0.22)', blur: 45, dur: 13, dx: -12, dy: 18  },
];

const SILK_LAYERS = [
    { origin: '15% 25%', color: 'rgba(228, 207, 245, 0.45)', blur: 90,  dur: 14, dx: 35,  dy: -22, scale: [1, 1.12, 1] as number[] },
    { origin: '82% 65%', color: 'rgba(245, 225, 205, 0.40)', blur: 110, dur: 18, dx: -45, dy: 30,  scale: [1, 1.18, 1] as number[] },
    { origin: '45% 40%', color: 'rgba(212, 181, 232, 0.30)', blur: 130, dur: 12, dx: 20,  dy: -15, scale: [1, 1.22, 1] as number[] },
    { origin: '70% 20%', color: 'rgba(252, 230, 208, 0.35)', blur: 100, dur: 16, dx: -30, dy: 25,  scale: [1, 1.10, 1] as number[] },
    { origin: '25% 75%', color: 'rgba(238, 218, 240, 0.28)', blur: 120, dur: 20, dx: 40,  dy: -18, scale: [1, 1.15, 1] as number[] },
];

const MedicalHeader = memo(() => {
    const silkLayersMemo = useMemo(() => SILK_LAYERS, []);
    const bokehOrbsMemo = useMemo(() => BOKEH_ORBS, []);

    return (
        <div className="relative w-full overflow-hidden" style={{ aspectRatio: '16 / 7', minHeight: 420, maxHeight: 720 }}>

            {/* ═══════════════════════════════════════════
                LAYER 0 — Base gradient canvas
            ═══════════════════════════════════════════ */}
            <div
                className="absolute inset-0"
                style={{
                    background: `
                        linear-gradient(160deg,
                            #ede0f5 0%,
                            #f5e8db 28%,
                            #faecd8 50%,
                            #f0ddef 72%,
                            #e8d5f2 100%
                        )`,
                }}
            />

            {/* ═══════════════════════════════════════════
                LAYER 1 — Flowing silk glass sheets
            ═══════════════════════════════════════════ */}
            {silkLayersMemo.map((layer, i) => (
                <motion.div
                    key={`silk-${i}`}
                    className="absolute inset-0 will-change-transform"
                    style={{
                        background: `radial-gradient(ellipse at ${layer.origin}, ${layer.color} 0%, transparent 55%)`,
                        filter: `blur(${layer.blur}px)`,
                    }}
                    animate={{
                        x: [0, layer.dx, 0],
                        y: [0, layer.dy, 0],
                        scale: layer.scale,
                    }}
                    transition={{
                        duration: layer.dur,
                        repeat: Infinity,
                        ease: 'easeInOut',
                        delay: i * 0.8,
                    }}
                />
            ))}

            {/* ═══════════════════════════════════════════
                LAYER 2 — Frosted glass membrane
            ═══════════════════════════════════════════ */}
            <div
                className="absolute inset-0"
                style={{
                    backgroundColor: 'rgba(255, 255, 255, 0.22)',
                    backdropFilter: 'blur(60px) saturate(1.6) brightness(1.04)',
                    WebkitBackdropFilter: 'blur(60px) saturate(1.6) brightness(1.04)',
                }}
            />

            {/* ═══════════════════════════════════════════
                LAYER 3 — Silk weave micro-texture
            ═══════════════════════════════════════════ */}
            <div
                className="absolute inset-0 opacity-[0.025]"
                style={{
                    backgroundImage: 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'4\' height=\'4\'%3E%3Crect width=\'4\' height=\'4\' fill=\'%23000\' fill-opacity=\'0\'/%3E%3Crect x=\'0\' y=\'0\' width=\'1\' height=\'1\' fill=\'%23000\' fill-opacity=\'0.08\'/%3E%3Crect x=\'2\' y=\'2\' width=\'1\' height=\'1\' fill=\'%23000\' fill-opacity=\'0.05\'/%3E%3C/svg%3E")',
                    backgroundSize: '4px 4px',
                }}
            />
            {/* Linen noise for photographic grain */}
            <div
                className="absolute inset-0 opacity-[0.018] mix-blend-overlay"
                style={{
                    backgroundImage: 'url("data:image/svg+xml,%3Csvg viewBox=\'0 0 200 200\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'n\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.9\' numOctaves=\'4\' stitchTiles=\'stitch\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23n)\'/%3E%3C/svg%3E")',
                    backgroundSize: '200px 200px',
                }}
            />

            {/* ═══════════════════════════════════════════
                LAYER 4 — Deep bokeh field
            ═══════════════════════════════════════════ */}
            <div className="absolute inset-0 overflow-hidden">
                {bokehOrbsMemo.map((orb, i) => (
                    <motion.div
                        key={`bokeh-${i}`}
                        className="absolute rounded-full will-change-transform"
                        style={{
                            left: orb.left,
                            top: orb.top,
                            width: orb.w,
                            height: orb.h,
                            background: `radial-gradient(circle, ${orb.color} 0%, transparent 70%)`,
                            filter: `blur(${orb.blur}px)`,
                        }}
                        animate={{
                            scale: [1, 1.25, 1],
                            opacity: [0.35, 0.55, 0.35],
                            x: [0, orb.dx, 0],
                            y: [0, orb.dy, 0],
                        }}
                        transition={{
                            duration: orb.dur,
                            repeat: Infinity,
                            ease: 'easeInOut',
                            delay: i * 0.6,
                        }}
                    />
                ))}
            </div>

            {/* ═══════════════════════════════════════════
                LAYER 5 — Cinematic studio lighting
            ═══════════════════════════════════════════ */}
            {/* Key light — soft warm from upper-right */}
            <div
                className="absolute inset-0 pointer-events-none"
                style={{
                    background: 'radial-gradient(ellipse at 72% 15%, rgba(255, 248, 240, 0.35) 0%, transparent 55%)',
                }}
            />
            {/* Fill light — cool lavender from upper-left */}
            <div
                className="absolute inset-0 pointer-events-none"
                style={{
                    background: 'radial-gradient(ellipse at 20% 10%, rgba(228, 210, 248, 0.25) 0%, transparent 50%)',
                }}
            />
            {/* Rim / backlight — subtle bottom glow */}
            <div
                className="absolute inset-0 pointer-events-none"
                style={{
                    background: 'radial-gradient(ellipse at 50% 95%, rgba(245, 230, 215, 0.20) 0%, transparent 45%)',
                }}
            />
            {/* Top gradient — soft light spill */}
            <div
                className="absolute inset-0 pointer-events-none"
                style={{
                    background: 'linear-gradient(180deg, rgba(255, 255, 255, 0.35) 0%, rgba(255, 255, 255, 0.08) 25%, transparent 45%)',
                }}
            />

            {/* ═══════════════════════════════════════════
                LAYER 6 — Cinematic vignette
            ═══════════════════════════════════════════ */}
            <div
                className="absolute inset-0 pointer-events-none"
                style={{
                    background: `
                        radial-gradient(ellipse at center, transparent 40%, rgba(0, 0, 0, 0.06) 75%, rgba(0, 0, 0, 0.12) 100%)
                    `,
                }}
            />


            {/* ═══════════════════════════════════════════
                LAYER 8 — Subtle animated light streak
            ═══════════════════════════════════════════ */}
            <motion.div
                className="absolute pointer-events-none"
                style={{
                    top: 0,
                    left: '-30%',
                    width: '20%',
                    height: '100%',
                    background: 'linear-gradient(100deg, transparent 0%, rgba(255,255,255,0.06) 40%, rgba(255,255,255,0.12) 50%, rgba(255,255,255,0.06) 60%, transparent 100%)',
                    transform: 'skewX(-15deg)',
                }}
                animate={{ left: ['-30%', '130%'] }}
                transition={{
                    duration: 6,
                    repeat: Infinity,
                    ease: 'easeInOut',
                    repeatDelay: 8,
                }}
            />
        </div>
    );
});

MedicalHeader.displayName = 'MedicalHeader';

export default MedicalHeader;
