'use client';

import { motion } from 'framer-motion';
import { memo, useMemo } from 'react';

/* ─── Horizontal helix geometry ─── */
const HELIX_POINTS = 16;
const HELIX_TURNS = 2.5;
const HELIX_RADIUS = 48;
const HELIX_WIDTH = 560;
const X_START = 40;
const CENTER_Y = 110;

function helixCoords(index: number, strand: 0 | 1) {
    const t = index / (HELIX_POINTS - 1);
    const angle = t * Math.PI * 2 * HELIX_TURNS + (strand === 1 ? Math.PI : 0);
    const x = X_START + t * HELIX_WIDTH;
    const y = CENTER_Y + Math.sin(angle) * HELIX_RADIUS;
    const z = Math.cos(angle);
    return { x, y, z };
}

function buildStrandPath(strand: 0 | 1): string {
    const pts = Array.from({ length: HELIX_POINTS }, (_, i) => helixCoords(i, strand));
    let d = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 1; i < pts.length - 1; i += 2) {
        const cp = pts[i];
        const end = pts[Math.min(i + 1, pts.length - 1)];
        d += ` Q ${cp.x} ${cp.y}, ${end.x} ${end.y}`;
    }
    if (pts.length % 2 === 0) {
        const last = pts[pts.length - 1];
        d += ` L ${last.x} ${last.y}`;
    }
    return d;
}

const HelixIcon = memo(() => {
    const { bonds, strandA, strandB, nodesA, nodesB } = useMemo(() => {
        const a = Array.from({ length: HELIX_POINTS }, (_, i) => helixCoords(i, 0));
        const b = Array.from({ length: HELIX_POINTS }, (_, i) => helixCoords(i, 1));
        const bondPairs = Array.from({ length: HELIX_POINTS }, (_, i) => ({
            x1: a[i].x, y1: a[i].y,
            x2: b[i].x, y2: b[i].y,
            zA: a[i].z, zB: b[i].z,
            midZ: (a[i].z + b[i].z) / 2,
        }));
        return {
            bonds: bondPairs,
            strandA: buildStrandPath(0),
            strandB: buildStrandPath(1),
            nodesA: a,
            nodesB: b,
        };
    }, []);

    return (
        /* 3D perspective wrapper */
        <div className="w-full" style={{ perspective: 1200 }}>
            {/* Primary 3D spin — continuous rotation around the longitudinal axis */}
            <motion.div
                className="w-full will-change-transform"
                style={{ transformStyle: 'preserve-3d' }}
                animate={{
                    rotateX: [0, 360],
                }}
                transition={{
                    duration: 20,
                    repeat: Infinity,
                    ease: 'linear',
                }}
            >
                {/* Secondary wobble — gentle multi-axis tilt for organic feel */}
                <motion.div
                    className="w-full"
                    style={{ transformStyle: 'preserve-3d' }}
                    animate={{
                        rotateY: [0, 6, 0, -6, 0],
                        rotateZ: [0, 1.2, 0, -1.2, 0],
                    }}
                    transition={{
                        duration: 12,
                        repeat: Infinity,
                        ease: 'easeInOut',
                    }}
                >
                    <div className="relative w-full" style={{ aspectRatio: '640 / 220' }}>
                        <svg
                            className="w-full h-full"
                            viewBox="0 0 640 220"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                        >
                            <defs>
                                {/* ── Pearl iridescent gradients ── */}
                                <linearGradient id="hx-pearl-a" x1="0%" y1="0%" x2="100%" y2="100%">
                                    <stop offset="0%" stopColor="#e4cff5" stopOpacity="0.95" />
                                    <stop offset="35%" stopColor="#f2dce8" stopOpacity="0.9" />
                                    <stop offset="65%" stopColor="#fbe8d8" stopOpacity="0.85" />
                                    <stop offset="100%" stopColor="#d8c0ed" stopOpacity="0.8" />
                                </linearGradient>
                                <linearGradient id="hx-pearl-b" x1="100%" y1="0%" x2="0%" y2="100%">
                                    <stop offset="0%" stopColor="#f5e1cc" stopOpacity="0.95" />
                                    <stop offset="35%" stopColor="#eedaf0" stopOpacity="0.9" />
                                    <stop offset="65%" stopColor="#e0d0f5" stopOpacity="0.85" />
                                    <stop offset="100%" stopColor="#fce6d0" stopOpacity="0.8" />
                                </linearGradient>

                                {/* Iridescent node fills */}
                                <radialGradient id="hx-node-pearl" cx="35%" cy="30%" r="70%">
                                    <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
                                    <stop offset="25%" stopColor="#f0e4f8" stopOpacity="0.85" />
                                    <stop offset="55%" stopColor="#e8d0f0" stopOpacity="0.75" />
                                    <stop offset="80%" stopColor="#d4b8e6" stopOpacity="0.65" />
                                    <stop offset="100%" stopColor="#c4a0d8" stopOpacity="0.55" />
                                </radialGradient>
                                <radialGradient id="hx-node-warm" cx="35%" cy="30%" r="70%">
                                    <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
                                    <stop offset="25%" stopColor="#faecd8" stopOpacity="0.85" />
                                    <stop offset="55%" stopColor="#f0d8c0" stopOpacity="0.75" />
                                    <stop offset="80%" stopColor="#e8c8a8" stopOpacity="0.65" />
                                    <stop offset="100%" stopColor="#ddb898" stopOpacity="0.55" />
                                </radialGradient>

                                {/* Bond gradient */}
                                <linearGradient id="hx-bond" x1="0%" y1="0%" x2="0%" y2="100%">
                                    <stop offset="0%" stopColor="#d8c0ed" stopOpacity="0.5" />
                                    <stop offset="50%" stopColor="#f5e1d0" stopOpacity="0.35" />
                                    <stop offset="100%" stopColor="#d8c0ed" stopOpacity="0.5" />
                                </linearGradient>

                                {/* Ambient glow */}
                                <radialGradient id="hx-ambient" cx="50%" cy="50%" r="50%">
                                    <stop offset="0%" stopColor="#e0d0f5" stopOpacity="0.35" />
                                    <stop offset="60%" stopColor="#e8d5f2" stopOpacity="0.15" />
                                    <stop offset="100%" stopColor="#e8d5f2" stopOpacity="0" />
                                </radialGradient>

                                {/* Filters */}
                                <filter id="hx-glow-soft" x="-50%" y="-50%" width="200%" height="200%">
                                    <feGaussianBlur stdDeviation="4" result="blur" />
                                    <feMerge>
                                        <feMergeNode in="blur" />
                                        <feMergeNode in="SourceGraphic" />
                                    </feMerge>
                                </filter>
                                <filter id="hx-glow-wide" x="-50%" y="-50%" width="200%" height="200%">
                                    <feGaussianBlur stdDeviation="8" result="blur" />
                                    <feMerge>
                                        <feMergeNode in="blur" />
                                        <feMergeNode in="SourceGraphic" />
                                    </feMerge>
                                </filter>
                                <filter id="hx-shadow" x="-30%" y="-30%" width="160%" height="160%">
                                    <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#c4a0d8" floodOpacity="0.35" />
                                </filter>
                                <filter id="hx-node-shadow" x="-50%" y="-50%" width="200%" height="200%">
                                    <feDropShadow dx="0" dy="1" stdDeviation="2" floodColor="#d4b5e8" floodOpacity="0.4" />
                                </filter>
                            </defs>

                            {/* ── Ambient background glow ── */}
                            <motion.ellipse
                                cx="320" cy="110" rx="280" ry="80"
                                fill="url(#hx-ambient)"
                                animate={{ opacity: [0.4, 0.6, 0.4], scale: [1, 1.03, 1] }}
                                transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
                            />

                            {/* ── Crystalline bond rungs ── */}
                            {bonds.map((b, i) => (
                                <motion.line
                                    key={`bond-${i}`}
                                    x1={b.x1} y1={b.y1} x2={b.x2} y2={b.y2}
                                    stroke="url(#hx-bond)"
                                    strokeWidth={1.4}
                                    strokeLinecap="round"
                                    opacity={0.45 + b.midZ * 0.2}
                                    initial={{ pathLength: 0, opacity: 0 }}
                                    animate={{ pathLength: 1, opacity: 0.45 + b.midZ * 0.2 }}
                                    transition={{ duration: 0.6, delay: 0.8 + i * 0.05, ease: 'easeOut' }}
                                />
                            ))}

                            {/* ── Strand A (lavender) ── */}
                            <motion.path
                                d={strandA}
                                stroke="url(#hx-pearl-a)"
                                strokeWidth="3.5"
                                strokeLinecap="round"
                                fill="none"
                                filter="url(#hx-shadow)"
                                initial={{ pathLength: 0, opacity: 0 }}
                                animate={{ pathLength: 1, opacity: 1 }}
                                transition={{ duration: 1.8, ease: [0.22, 1, 0.36, 1] }}
                            />
                            <motion.path
                                d={strandA}
                                stroke="url(#hx-pearl-a)"
                                strokeWidth="7"
                                strokeLinecap="round"
                                fill="none"
                                opacity={0.15}
                                filter="url(#hx-glow-wide)"
                                initial={{ pathLength: 0 }}
                                animate={{ pathLength: 1 }}
                                transition={{ duration: 1.8, ease: [0.22, 1, 0.36, 1] }}
                            />

                            {/* ── Strand B (warm beige) ── */}
                            <motion.path
                                d={strandB}
                                stroke="url(#hx-pearl-b)"
                                strokeWidth="3.5"
                                strokeLinecap="round"
                                fill="none"
                                filter="url(#hx-shadow)"
                                initial={{ pathLength: 0, opacity: 0 }}
                                animate={{ pathLength: 1, opacity: 1 }}
                                transition={{ duration: 1.8, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
                            />
                            <motion.path
                                d={strandB}
                                stroke="url(#hx-pearl-b)"
                                strokeWidth="7"
                                strokeLinecap="round"
                                fill="none"
                                opacity={0.15}
                                filter="url(#hx-glow-wide)"
                                initial={{ pathLength: 0 }}
                                animate={{ pathLength: 1 }}
                                transition={{ duration: 1.8, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
                            />

                            {/* ── Pearl nodes — Strand A ── */}
                            {nodesA.map((n, i) => (
                                <g key={`nA-${i}`}>
                                    <motion.circle
                                        cx={n.x} cy={n.y} r={7}
                                        fill="url(#hx-node-pearl)"
                                        filter="url(#hx-glow-soft)"
                                        opacity={0}
                                        initial={{ scale: 0, opacity: 0 }}
                                        animate={{ scale: [0, 1.6, 1.2], opacity: [0, 0.25, 0.15] }}
                                        transition={{ duration: 1.2, delay: 0.6 + i * 0.07, ease: 'easeOut', repeat: Infinity, repeatDelay: 4 }}
                                    />
                                    <motion.circle
                                        cx={n.x} cy={n.y}
                                        r={4 + n.z * 1}
                                        fill="url(#hx-node-pearl)"
                                        filter="url(#hx-node-shadow)"
                                        initial={{ scale: 0, opacity: 0 }}
                                        animate={{ scale: 1, opacity: 0.7 + n.z * 0.2 }}
                                        transition={{ duration: 0.5, delay: 0.5 + i * 0.07, ease: 'backOut' }}
                                    />
                                    <motion.circle
                                        cx={n.x - 1.5} cy={n.y - 1.5} r={1.6}
                                        fill="white" opacity={0}
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 0.85 }}
                                        transition={{ duration: 0.3, delay: 0.7 + i * 0.07 }}
                                    />
                                </g>
                            ))}

                            {/* ── Pearl nodes — Strand B ── */}
                            {nodesB.map((n, i) => (
                                <g key={`nB-${i}`}>
                                    <motion.circle
                                        cx={n.x} cy={n.y} r={7}
                                        fill="url(#hx-node-warm)"
                                        filter="url(#hx-glow-soft)"
                                        opacity={0}
                                        initial={{ scale: 0, opacity: 0 }}
                                        animate={{ scale: [0, 1.6, 1.2], opacity: [0, 0.25, 0.15] }}
                                        transition={{ duration: 1.2, delay: 0.7 + i * 0.07, ease: 'easeOut', repeat: Infinity, repeatDelay: 4.5 }}
                                    />
                                    <motion.circle
                                        cx={n.x} cy={n.y}
                                        r={4 + n.z * 1}
                                        fill="url(#hx-node-warm)"
                                        filter="url(#hx-node-shadow)"
                                        initial={{ scale: 0, opacity: 0 }}
                                        animate={{ scale: 1, opacity: 0.7 + n.z * 0.2 }}
                                        transition={{ duration: 0.5, delay: 0.6 + i * 0.07, ease: 'backOut' }}
                                    />
                                    <motion.circle
                                        cx={n.x - 1.5} cy={n.y - 1.5} r={1.6}
                                        fill="white" opacity={0}
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 0.85 }}
                                        transition={{ duration: 0.3, delay: 0.8 + i * 0.07 }}
                                    />
                                </g>
                            ))}

                            {/* ── Floating sparkle particles ── */}
                            {[
                                { cx: 80,  cy: 50,  r: 1.2, dur: 5,   del: 0 },
                                { cx: 180, cy: 160, r: 1.0, dur: 6,   del: 1.2 },
                                { cx: 300, cy: 40,  r: 1.3, dur: 5.5, del: 0.6 },
                                { cx: 420, cy: 170, r: 1.0, dur: 4.5, del: 1.8 },
                                { cx: 520, cy: 60,  r: 0.8, dur: 7,   del: 0.3 },
                                { cx: 240, cy: 170, r: 0.9, dur: 6.5, del: 2.0 },
                                { cx: 560, cy: 140, r: 1.1, dur: 5,   del: 1.0 },
                                { cx: 140, cy: 70,  r: 0.7, dur: 5.8, del: 0.8 },
                                { cx: 480, cy: 45,  r: 1.0, dur: 5.2, del: 1.5 },
                                { cx: 360, cy: 165, r: 0.9, dur: 6.2, del: 0.4 },
                            ].map((p, i) => (
                                <motion.circle
                                    key={`sparkle-${i}`}
                                    cx={p.cx} cy={p.cy} r={p.r}
                                    fill="white"
                                    initial={{ opacity: 0, y: 0 }}
                                    animate={{
                                        opacity: [0, 0.8, 0],
                                        y: [-6, 6, -6],
                                        x: [-3, 3, -3],
                                    }}
                                    transition={{
                                        duration: p.dur,
                                        delay: p.del,
                                        repeat: Infinity,
                                        ease: 'easeInOut',
                                    }}
                                />
                            ))}

                            {/* ── Iridescent shimmer traveling along helix ── */}
                            <motion.circle
                                cx="40" cy="110" r="3.5"
                                fill="white"
                                opacity={0}
                                filter="url(#hx-glow-soft)"
                                animate={{
                                    cx: [40, 600, 40],
                                    opacity: [0, 0.65, 0.65, 0],
                                }}
                                transition={{
                                    duration: 4.5,
                                    repeat: Infinity,
                                    ease: 'easeInOut',
                                    repeatDelay: 1.5,
                                }}
                            />
                        </svg>
                    </div>
                </motion.div>
            </motion.div>
        </div>
    );
});

HelixIcon.displayName = 'HelixIcon';

export default HelixIcon;
