'use client';

import { useState, useRef } from 'react';
import { motion, AnimatePresence, useInView } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import Image from 'next/image';

// ─── Data Types ───────────────────────────────────────────────────────────────

interface PillarRoomData {
    pillarKey: string;
    imageSrc: string;
    imageAlt: string;
    roomLabel: string;
    wallGradient: string;
    floorGradient: string;
    ceilingColor: string;
    gridColor: string;
    accentColor: string;
    glowColor: string;
}

// ─── Room / Pillar Definitions ────────────────────────────────────────────────

const PILLAR_ROOMS: PillarRoomData[] = [
    {
        pillarKey: 'sanitary',
        imageSrc: '/rygor.png',
        imageAlt: 'Strict sanitary rigor',
        roomLabel: 'Lobby',
        wallGradient:
            'linear-gradient(180deg, rgba(245,240,255,0.95) 0%, rgba(230,220,248,0.85) 100%)',
        floorGradient:
            'linear-gradient(180deg, rgba(251,247,241,0.95) 0%, rgba(236,225,212,0.9) 100%)',
        ceilingColor: 'rgba(255,255,255,0.98)',
        gridColor: 'rgba(139,92,246,0.15)',
        accentColor: 'rgb(139,92,246)',
        glowColor: 'rgba(139,92,246,0.22)',
    },
    {
        pillarKey: 'verification',
        imageSrc: '/weryfik.png',
        imageAlt: 'Patient verification',
        roomLabel: 'Operating Theatre',
        wallGradient:
            'linear-gradient(180deg, rgba(235,244,255,0.95) 0%, rgba(210,228,252,0.85) 100%)',
        floorGradient:
            'linear-gradient(180deg, rgba(235,244,255,0.95) 0%, rgba(210,228,252,0.9) 100%)',
        ceilingColor: 'rgba(250,253,255,0.98)',
        gridColor: 'rgba(59,130,246,0.14)',
        accentColor: 'rgb(59,130,246)',
        glowColor: 'rgba(59,130,246,0.2)',
    },
    {
        pillarKey: 'isolation',
        imageSrc: '/jednooosobowe.png',
        imageAlt: 'Isolation and comfort',
        roomLabel: 'Recovery Suite',
        wallGradient:
            'linear-gradient(180deg, rgba(235,252,240,0.95) 0%, rgba(210,248,222,0.85) 100%)',
        floorGradient:
            'linear-gradient(180deg, rgba(235,252,240,0.95) 0%, rgba(210,248,222,0.9) 100%)',
        ceilingColor: 'rgba(247,255,249,0.98)',
        gridColor: 'rgba(34,197,94,0.12)',
        accentColor: 'rgb(34,197,94)',
        glowColor: 'rgba(34,197,94,0.18)',
    },
    {
        pillarKey: 'staff',
        imageSrc: '/dedykowany.png',
        imageAlt: 'Dedicated staff',
        roomLabel: 'Consultation Suite',
        wallGradient:
            'linear-gradient(180deg, rgba(255,248,235,0.95) 0%, rgba(252,235,200,0.85) 100%)',
        floorGradient:
            'linear-gradient(180deg, rgba(255,248,235,0.95) 0%, rgba(252,235,200,0.9) 100%)',
        ceilingColor: 'rgba(255,252,245,0.98)',
        gridColor: 'rgba(206,162,119,0.16)',
        accentColor: 'rgb(206,162,119)',
        glowColor: 'rgba(206,162,119,0.28)',
    },
    {
        pillarKey: 'diagnostics',
        imageSrc: '/rrygor%20scisly.png',
        imageAlt: 'Extended diagnostics',
        roomLabel: 'Concierge',
        wallGradient:
            'linear-gradient(180deg, rgba(253,240,248,0.95) 0%, rgba(248,220,238,0.85) 100%)',
        floorGradient:
            'linear-gradient(180deg, rgba(253,240,248,0.95) 0%, rgba(248,220,238,0.9) 100%)',
        ceilingColor: 'rgba(255,247,253,0.98)',
        gridColor: 'rgba(119,82,98,0.14)',
        accentColor: 'rgb(119,82,98)',
        glowColor: 'rgba(119,82,98,0.22)',
    },
];

// ─── Room Scene Component ─────────────────────────────────────────────────────

interface RoomSceneProps {
    room: PillarRoomData;
    roomIndex: number;
}

function RoomScene({ room, roomIndex }: RoomSceneProps) {
    const { t } = useTranslation();

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.01 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0 overflow-hidden"
            aria-label={`${room.roomLabel} — ${t(`ourCenter.safety.pillars.${room.pillarKey}.title`)}`}
        >
            {/* Room atmosphere */}
            <div className="absolute inset-0" style={{ background: room.wallGradient }} />

            {/* Ceiling strip */}
            <div
                className="absolute top-0 left-0 right-0 h-[30%]"
                style={{
                    background: `linear-gradient(180deg, ${room.ceilingColor} 0%, transparent 100%)`,
                }}
            />

            {/* Perspective floor with grid */}
            <div
                className="absolute bottom-0 left-0 right-0 h-[55%] overflow-hidden"
                style={{ perspective: '220px' }}
            >
                <div
                    className="absolute inset-0"
                    style={{
                        transform: 'rotateX(35deg)',
                        transformOrigin: 'top center',
                        background: room.floorGradient,
                    }}
                >
                    <div
                        className="absolute inset-0"
                        style={{
                            backgroundImage: `
                                repeating-linear-gradient(0deg, ${room.gridColor} 0px, transparent 1px, transparent 29px, ${room.gridColor} 30px),
                                repeating-linear-gradient(90deg, ${room.gridColor} 0px, transparent 1px, transparent 29px, ${room.gridColor} 30px)
                            `,
                        }}
                    />
                </div>
            </div>

            {/* Center radial glow */}
            <div
                className="absolute inset-0 pointer-events-none"
                style={{
                    background: `radial-gradient(ellipse 60% 50% at 50% 52%, ${room.glowColor} 0%, transparent 100%)`,
                }}
            />

            {/* Floating pillar icon */}
            <motion.div
                className="absolute"
                style={{ top: '24%', left: '50%', x: '-50%' }}
                animate={{ y: [0, -10, 0] }}
                transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
            >
                <div className="relative">
                    {/* Glow halo */}
                    <div
                        className="absolute -inset-3 rounded-3xl blur-2xl"
                        style={{ background: room.glowColor, opacity: 0.75 }}
                    />
                    {/* Icon card */}
                    <div
                        className="relative flex items-center justify-center rounded-2xl"
                        style={{
                            width: 76,
                            height: 76,
                            background: 'rgba(255,255,255,0.88)',
                            backdropFilter: 'blur(14px)',
                            border: '1.5px solid rgba(255,255,255,0.75)',
                            boxShadow: `0 10px 44px ${room.glowColor}, 0 3px 10px rgba(0,0,0,0.07)`,
                        }}
                    >
                        <Image
                            src={room.imageSrc}
                            alt={room.imageAlt}
                            width={44}
                            height={44}
                            className="w-11 h-11 object-contain"
                            unoptimized
                        />
                    </div>
                </div>
            </motion.div>

            {/* Room identity badge */}
            <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="absolute bottom-10 left-0 right-0 flex flex-col items-center gap-1.5"
            >
                <div
                    className="flex items-center gap-2 rounded-full px-4 py-1.5"
                    style={{
                        background: 'rgba(255,255,255,0.76)',
                        backdropFilter: 'blur(10px)',
                        border: '1px solid rgba(255,255,255,0.55)',
                        boxShadow: '0 3px 18px rgba(0,0,0,0.07)',
                    }}
                >
                    <div
                        className="w-2 h-2 rounded-full"
                        style={{ background: room.accentColor }}
                    />
                    <span
                        className="text-[11px] font-bold uppercase tracking-widest"
                        style={{ color: 'rgb(62,47,37)' }}
                    >
                        {room.roomLabel}
                    </span>
                </div>
                <p
                    className="text-[11px] font-semibold text-center max-w-[190px] leading-snug"
                    style={{ color: 'rgba(62,47,37,0.62)' }}
                >
                    {t(`ourCenter.safety.pillars.${room.pillarKey}.title`)}
                </p>
            </motion.div>

            {/* Wayfinding: pillar counter */}
            <div className="absolute top-3 right-3">
                <div
                    className="rounded-lg px-3 py-1.5"
                    style={{
                        background: 'rgba(255,255,255,0.65)',
                        backdropFilter: 'blur(8px)',
                        border: '1px solid rgba(255,255,255,0.5)',
                    }}
                >
                    <span
                        className="text-[10px] font-bold tracking-widest"
                        style={{ color: room.accentColor }}
                    >
                        {String(roomIndex + 1).padStart(2, '0')}
                    </span>
                    <span className="text-[10px]" style={{ color: 'rgba(62,47,37,0.38)' }}>
                        &nbsp;/ 05
                    </span>
                </div>
            </div>

            {/* Horizon accent line */}
            <div
                className="absolute left-8 right-8"
                style={{
                    top: '43%',
                    height: '1px',
                    background: `linear-gradient(90deg, transparent 0%, ${room.accentColor}50 30%, ${room.accentColor}70 50%, ${room.accentColor}50 70%, transparent 100%)`,
                }}
            />

            {/* Floating ambient particles */}
            {([0, 1, 2, 3] as const).map((i) => (
                <motion.div
                    key={i}
                    className="absolute rounded-full pointer-events-none"
                    style={{
                        width: 5 + (i % 2) * 4,
                        height: 5 + (i % 2) * 4,
                        background: room.accentColor,
                        top: `${16 + i * 14}%`,
                        ...(i % 2 === 0 ? { left: `${10 + i * 6}%` } : { right: `${12 + i * 5}%` }),
                        opacity: 0.22,
                    }}
                    animate={{
                        y: [0, -(10 + i * 4), 0],
                        opacity: [0.22, 0.4, 0.22],
                    }}
                    transition={{
                        duration: 2.6 + i * 0.9,
                        repeat: Infinity,
                        ease: 'easeInOut',
                        delay: i * 0.55,
                    }}
                />
            ))}
        </motion.div>
    );
}

// ─── Main Section ─────────────────────────────────────────────────────────────

const FivePillarsSection = () => {
    const { t } = useTranslation();
    const sectionRef = useRef<HTMLElement>(null);
    const isInView = useInView(sectionRef, { once: true, amount: 0.1 });
    const [activeRoom, setActiveRoom] = useState(0);

    const activeData = PILLAR_ROOMS[activeRoom];

    return (
        <section
            ref={sectionRef}
            data-bp="five-pillars-safety"
            aria-labelledby="pillars-section-heading"
            className="relative py-20 overflow-hidden bg-transparent"
        >
            {/* Section ambient background */}
            <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
                <div
                    className="absolute inset-0"
                    style={{
                        background:
                            'radial-gradient(ellipse 80% 60% at 50% 0%, rgba(119,82,98,0.07) 0%, transparent 60%)',
                    }}
                />
                <div
                    className="absolute bottom-0 left-0 right-0 h-96"
                    style={{
                        background:
                            'linear-gradient(180deg, transparent 0%, rgba(206,162,119,0.04) 100%)',
                    }}
                />
            </div>

            <div className="max-w-[1600px] mx-auto px-4 sm:px-12 lg:px-20 xl:px-32">
                {/* ── Section Header — project premium glass panel ── */}
                <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    animate={isInView ? { opacity: 1, y: 0 } : {}}
                    transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                    className="relative mb-10 group"
                >
                    {/* Outer glow */}
                    <div
                        className="absolute -inset-4 rounded-[2.5rem] blur-2xl group-hover:blur-3xl transition-all duration-700 -z-10"
                        style={{
                            background:
                                'linear-gradient(135deg, rgba(139,92,246,0.08) 0%, rgba(206,162,119,0.06) 50%, rgba(255,255,255,0.04) 100%)',
                            opacity: '0.2',
                        }}
                    />

                    {/* Gradient border */}
                    <div className="absolute inset-0 rounded-[2.5rem] -z-10">
                        <div className="w-full h-full rounded-[2.5rem] p-px">
                            <div className="w-full h-full rounded-[2.5rem] bg-gradient-to-br from-white/30 via-white/10 to-white/20 dark:from-white/15 dark:via-white/05 dark:to-white/10" />
                        </div>
                    </div>

                    {/* Main glass panel */}
                    <div className="relative rounded-[2.5rem] bg-gradient-to-br from-white/35 via-white/20 to-white/30 dark:from-white/08 dark:via-white/04 dark:to-white/06 backdrop-blur-[20px] shadow-xl border border-white/15 dark:border-white/05 transition-all duration-500 overflow-hidden">
                        {/* Inner shimmer */}
                        <div className="absolute inset-0 bg-gradient-to-br from-white/20 via-transparent to-transparent opacity-20 pointer-events-none" />

                        <div className="relative z-10 px-6 py-8 space-y-3">
                            {/* Subtitle overline */}
                            <motion.div
                                initial={{ opacity: 0, y: 10 }}
                                animate={isInView ? { opacity: 1, y: 0 } : {}}
                                transition={{ duration: 0.6, delay: 0.15 }}
                                className="flex items-center justify-center gap-3"
                            >
                                <div className="h-px w-8 bg-gradient-to-r from-transparent to-primary/20" />
                                <span className="text-xs uppercase tracking-[0.2em] text-foreground/40 font-medium text-center">
                                    {t('ourCenter.safety.subtitle')}
                                </span>
                                <div className="h-px w-8 bg-gradient-to-l from-transparent to-primary/20" />
                            </motion.div>

                            {/* Main title */}
                            <motion.h2
                                id="pillars-section-heading"
                                initial={{ opacity: 0, y: 15 }}
                                animate={isInView ? { opacity: 1, y: 0 } : {}}
                                transition={{
                                    duration: 0.6,
                                    delay: 0.25,
                                    ease: [0.22, 1, 0.36, 1],
                                }}
                                className="font-script text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight text-center leading-tight"
                            >
                                <span className="bg-gradient-to-r from-foreground via-foreground/80 to-foreground bg-clip-text text-transparent">
                                    {t('ourCenter.safety.title')
                                        .split('\n')
                                        .map((line, i, arr) => (
                                            <span key={i}>
                                                {line}
                                                {i < arr.length - 1 && <br />}
                                            </span>
                                        ))}
                                </span>
                            </motion.h2>
                        </div>
                    </div>
                </motion.div>

                {/* ── Two-column content grid ── */}
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-8 xl:gap-12 items-stretch">
                    {/* ── Left: Pillar cards ── */}
                    <div
                        role="list"
                        aria-label="Five pillars of AMC safety"
                        className="flex flex-col gap-4 h-full"
                    >
                        {PILLAR_ROOMS.map((room, idx) => {
                            const isActive = activeRoom === idx;
                            return (
                                <motion.div
                                    key={room.pillarKey}
                                    role="listitem"
                                    className="flex-1"
                                    initial={{ opacity: 0, x: -24 }}
                                    animate={isInView ? { opacity: 1, x: 0 } : {}}
                                    transition={{
                                        duration: 0.65,
                                        delay: 0.1 + idx * 0.1,
                                        ease: [0.22, 1, 0.36, 1],
                                    }}
                                >
                                    <motion.button
                                        onClick={() => setActiveRoom(idx)}
                                        whileHover={{ scale: 1.012, x: 4 }}
                                        whileTap={{ scale: 0.99 }}
                                        className="group/card relative w-full h-full text-left rounded-[1.25rem] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgb(119,82,98)]/50 focus-visible:ring-offset-2"
                                        aria-label={`${t(`ourCenter.safety.pillars.${room.pillarKey}.title`)} — explore in virtual walkthrough`}
                                        aria-pressed={isActive}
                                    >
                                        {/* Active glow behind card */}
                                        <AnimatePresence>
                                            {isActive && (
                                                <motion.div
                                                    key="active-glow"
                                                    initial={{ opacity: 0 }}
                                                    animate={{ opacity: 1 }}
                                                    exit={{ opacity: 0 }}
                                                    className="absolute -inset-1 rounded-[1.5rem] blur-xl pointer-events-none"
                                                    style={{
                                                        background: room.glowColor,
                                                        opacity: 0.55,
                                                    }}
                                                />
                                            )}
                                        </AnimatePresence>

                                        {/* Card surface */}
                                        <div
                                            className="relative flex items-center gap-5 rounded-[1.5rem] p-5 sm:p-6 h-full min-h-[96px] overflow-hidden transition-[border-color,box-shadow] duration-300"
                                            style={{
                                                background: isActive
                                                    ? 'linear-gradient(135deg, rgba(255,255,255,0.78) 0%, rgba(255,255,255,0.55) 100%)'
                                                    : 'linear-gradient(135deg, rgba(251,247,241,0.9) 0%, rgba(246,237,227,0.75) 100%)',
                                                border: `1.5px solid ${isActive ? `${room.accentColor}55` : 'rgba(221,202,183,0.55)'}`,
                                                boxShadow: isActive
                                                    ? `0 8px 32px ${room.glowColor}, 0 2px 8px rgba(0,0,0,0.05)`
                                                    : '0 3px 12px rgba(135,99,72,0.09)',
                                                backdropFilter: 'blur(16px)',
                                            }}
                                        >
                                            {/* Shimmer sweep */}
                                            <motion.div
                                                className="absolute inset-0 pointer-events-none"
                                                style={{
                                                    background:
                                                        'linear-gradient(108deg, transparent 38%, rgba(255,245,234,0.55) 50%, transparent 62%)',
                                                }}
                                                initial={{ x: '-110%' }}
                                                whileHover={{ x: '210%' }}
                                                transition={{ duration: 1.3, ease: 'easeInOut' }}
                                            />

                                            {/* Left active indicator bar */}
                                            <motion.div
                                                className="absolute left-0 top-1/2 -translate-y-1/2 w-1.5 rounded-r-full"
                                                style={{ background: room.accentColor }}
                                                animate={{
                                                    height: isActive ? 48 : 0,
                                                    opacity: isActive ? 1 : 0,
                                                }}
                                                transition={{ duration: 0.35, ease: 'easeOut' }}
                                            />

                                            {/* Pillar ordinal (top-right) */}
                                            <span
                                                className="absolute top-3 right-4 text-[10px] font-extrabold tracking-widest transition-colors duration-300"
                                                style={{
                                                    color: isActive
                                                        ? room.accentColor
                                                        : 'rgba(62,47,37,0.22)',
                                                }}
                                            >
                                                {String(idx + 1).padStart(2, '0')}
                                            </span>

                                            {/* Icon shell */}
                                            <div
                                                className="relative flex-shrink-0 flex items-center justify-center rounded-2xl transition-all duration-300"
                                                style={{
                                                    width: 68,
                                                    height: 68,
                                                    background: isActive
                                                        ? 'rgba(255,255,255,0.92)'
                                                        : 'rgba(251,247,241,0.8)',
                                                    border: `1.5px solid ${isActive ? `${room.accentColor}60` : 'rgba(221,202,183,0.45)'}`,
                                                    boxShadow: isActive
                                                        ? `0 4px 20px ${room.glowColor}`
                                                        : '0 2px 8px rgba(135,99,72,0.1)',
                                                }}
                                            >
                                                <motion.div
                                                    animate={{ y: [0, -3, 0] }}
                                                    transition={{
                                                        duration: 3,
                                                        repeat: Infinity,
                                                        ease: 'easeInOut',
                                                        delay: idx * 0.52,
                                                    }}
                                                >
                                                    <Image
                                                        src={room.imageSrc}
                                                        alt={room.imageAlt}
                                                        width={40}
                                                        height={40}
                                                        className="w-10 h-10 object-contain"
                                                        unoptimized
                                                    />
                                                </motion.div>
                                            </div>

                                            {/* Text block */}
                                            <div className="flex-1 min-w-0 pr-8">
                                                <h3
                                                    className="text-base sm:text-[17px] font-semibold tracking-tight leading-snug"
                                                    style={{ color: 'rgb(62,47,37)' }}
                                                >
                                                    {t(
                                                        `ourCenter.safety.pillars.${room.pillarKey}.title`
                                                    )}
                                                </h3>
                                                <p
                                                    className="mt-1.5 text-sm sm:text-[15px] leading-relaxed line-clamp-2"
                                                    style={{ color: 'rgba(111,85,66,0.82)' }}
                                                >
                                                    {t(
                                                        `ourCenter.safety.pillars.${room.pillarKey}.desc`
                                                    )}
                                                </p>
                                            </div>

                                            {/* Room badge (bottom-right) */}
                                            <div className="absolute bottom-3 right-4">
                                                <div
                                                    className="flex items-center gap-1.5 rounded-full px-2.5 py-0.5 transition-all duration-300"
                                                    style={{
                                                        background: isActive
                                                            ? room.glowColor
                                                            : 'rgba(221,202,183,0.35)',
                                                    }}
                                                >
                                                    <div
                                                        className="w-1.5 h-1.5 rounded-full"
                                                        style={{
                                                            background: isActive
                                                                ? room.accentColor
                                                                : 'rgba(111,85,66,0.35)',
                                                        }}
                                                    />
                                                    <span
                                                        className="text-[9px] font-bold uppercase tracking-widest"
                                                        style={{
                                                            color: isActive
                                                                ? 'rgb(62,47,37)'
                                                                : 'rgba(62,47,37,0.45)',
                                                        }}
                                                    >
                                                        {room.roomLabel}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    </motion.button>
                                </motion.div>
                            );
                        })}
                    </div>

                    {/* ── Right: 3D walkthrough panel ── */}
                    <motion.div
                        className="relative flex flex-col"
                        initial={{ opacity: 0, x: 30 }}
                        animate={isInView ? { opacity: 1, x: 0 } : {}}
                        transition={{ duration: 0.85, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
                    >
                        {/* Reactive ambient glow */}
                        <motion.div
                            className="absolute -inset-6 rounded-[3rem] blur-3xl pointer-events-none"
                            animate={{
                                background: `radial-gradient(ellipse at center, ${activeData.glowColor} 0%, transparent 65%)`,
                            }}
                            transition={{ duration: 0.55, ease: 'easeOut' }}
                        />

                        {/* Outer glass panel */}
                        <div
                            className="relative overflow-hidden rounded-[2rem] border border-white/20 group"
                            style={{
                                background:
                                    'linear-gradient(135deg, rgba(255,255,255,0.48) 0%, rgba(255,255,255,0.28) 100%)',
                                backdropFilter: 'blur(22px)',
                                boxShadow:
                                    '0 20px 56px rgba(0,0,0,0.1), 0 4px 16px rgba(0,0,0,0.06), inset 0 1px 0 rgba(255,255,255,0.45)',
                            }}
                        >
                            {/* Chrome title bar */}
                            <div
                                className="relative flex items-center justify-between px-5 py-3.5 border-b border-white/20"
                                style={{ background: 'rgba(255,255,255,0.28)' }}
                            >
                                <div className="flex items-center gap-3">
                                    {/* Traffic lights */}
                                    <div className="flex gap-1.5" aria-hidden="true">
                                        {[
                                            'rgba(255,95,87,0.75)',
                                            'rgba(255,189,68,0.75)',
                                            'rgba(40,200,64,0.75)',
                                        ].map((bg, i) => (
                                            <div
                                                key={i}
                                                className="w-3 h-3 rounded-full"
                                                style={{ background: bg }}
                                            />
                                        ))}
                                    </div>
                                    <span
                                        className="text-[11px] font-semibold tracking-widest uppercase"
                                        style={{ color: 'rgba(62,47,37,0.65)' }}
                                    >
                                        AMC Virtual Walkthrough
                                    </span>
                                </div>

                                {/* Status badge */}
                                <div
                                    className="rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-widest border"
                                    style={{
                                        background: 'rgba(255,255,255,0.45)',
                                        borderColor: 'rgba(255,255,255,0.4)',
                                        color: activeData.accentColor,
                                    }}
                                >
                                    3D Preview
                                </div>
                            </div>

                            {/* Viewport */}
                            <div
                                className="relative overflow-hidden"
                                style={{ aspectRatio: '4/3' }}
                                role="region"
                                aria-label="3D virtual room walkthrough"
                                aria-live="polite"
                            >
                                {/* Animated room scenes */}
                                <AnimatePresence mode="wait">
                                    <RoomScene
                                        key={activeRoom}
                                        room={activeData}
                                        roomIndex={activeRoom}
                                    />
                                </AnimatePresence>

                                {/* Wayfinding HUD: location + progress */}
                                <div className="absolute top-4 left-4 flex flex-col gap-2 pointer-events-none z-10">
                                    <div
                                        className="flex items-center gap-2 rounded-xl px-3 py-2"
                                        style={{
                                            background: 'rgba(255,255,255,0.58)',
                                            backdropFilter: 'blur(10px)',
                                            border: '1px solid rgba(255,255,255,0.48)',
                                            boxShadow: '0 2px 14px rgba(0,0,0,0.07)',
                                        }}
                                    >
                                        {/* Location pin */}
                                        <svg
                                            width="11"
                                            height="14"
                                            viewBox="0 0 11 14"
                                            fill="none"
                                            aria-hidden="true"
                                        >
                                            <path
                                                d="M5.5 0C2.74 0 0.5 2.24 0.5 5c0 3.75 5 9 5 9s5-5.25 5-9c0-2.76-2.24-5-5-5zm0 6.5c-.83 0-1.5-.67-1.5-1.5S4.67 3.5 5.5 3.5s1.5.67 1.5 1.5S6.33 6.5 5.5 6.5z"
                                                fill={activeData.accentColor}
                                                fillOpacity="0.75"
                                            />
                                        </svg>
                                        <span
                                            className="text-[11px] font-semibold tracking-wide"
                                            style={{ color: 'rgb(62,47,37)' }}
                                        >
                                            {activeData.roomLabel}
                                        </span>
                                    </div>

                                    {/* Dot progress indicator */}
                                    <div
                                        className="flex items-center gap-1.5 px-3 py-2 rounded-xl"
                                        style={{
                                            background: 'rgba(255,255,255,0.48)',
                                            backdropFilter: 'blur(8px)',
                                            border: '1px solid rgba(255,255,255,0.38)',
                                        }}
                                    >
                                        {PILLAR_ROOMS.map((_, i) => (
                                            <motion.div
                                                key={i}
                                                className="rounded-full"
                                                animate={{
                                                    width: i === activeRoom ? 18 : 6,
                                                    background:
                                                        i === activeRoom
                                                            ? activeData.accentColor
                                                            : 'rgba(62,47,37,0.2)',
                                                }}
                                                style={{ height: 6 }}
                                                transition={{ duration: 0.3 }}
                                            />
                                        ))}
                                    </div>
                                </div>

                                {/* Prev / Next arrows */}
                                <button
                                    onClick={() => setActiveRoom((p) => (p - 1 + 5) % 5)}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 z-10 flex items-center justify-center rounded-full transition-all duration-200 hover:scale-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgb(119,82,98)]/50"
                                    style={{
                                        width: 36,
                                        height: 36,
                                        background: 'rgba(255,255,255,0.7)',
                                        backdropFilter: 'blur(10px)',
                                        border: '1px solid rgba(255,255,255,0.55)',
                                        boxShadow: '0 4px 18px rgba(0,0,0,0.1)',
                                    }}
                                    aria-label="Previous area"
                                >
                                    <svg
                                        width="14"
                                        height="14"
                                        viewBox="0 0 14 14"
                                        fill="none"
                                        aria-hidden="true"
                                    >
                                        <path
                                            d="M9 2.5L4.5 7L9 11.5"
                                            stroke="rgba(62,47,37,0.75)"
                                            strokeWidth="2"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                        />
                                    </svg>
                                </button>

                                <button
                                    onClick={() => setActiveRoom((p) => (p + 1) % 5)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 z-10 flex items-center justify-center rounded-full transition-all duration-200 hover:scale-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgb(119,82,98)]/50"
                                    style={{
                                        width: 36,
                                        height: 36,
                                        background: 'rgba(255,255,255,0.7)',
                                        backdropFilter: 'blur(10px)',
                                        border: '1px solid rgba(255,255,255,0.55)',
                                        boxShadow: '0 4px 18px rgba(0,0,0,0.1)',
                                    }}
                                    aria-label="Next area"
                                >
                                    <svg
                                        width="14"
                                        height="14"
                                        viewBox="0 0 14 14"
                                        fill="none"
                                        aria-hidden="true"
                                    >
                                        <path
                                            d="M5 2.5L9.5 7L5 11.5"
                                            stroke="rgba(62,47,37,0.75)"
                                            strokeWidth="2"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                        />
                                    </svg>
                                </button>
                            </div>

                            {/* Room navigation bar */}
                            <nav
                                className="relative border-t border-white/20 px-4 py-3.5"
                                style={{ background: 'rgba(255,255,255,0.2)' }}
                                aria-label="Virtual walkthrough area navigation"
                            >
                                <div className="flex items-center gap-1.5">
                                    <span
                                        className="mr-1 text-[9px] font-bold uppercase tracking-[0.22em] flex-shrink-0"
                                        style={{ color: 'rgba(62,47,37,0.38)' }}
                                    >
                                        Areas
                                    </span>
                                    {PILLAR_ROOMS.map((room, idx) => {
                                        const isActive = activeRoom === idx;
                                        return (
                                            <motion.button
                                                key={room.pillarKey}
                                                onClick={() => setActiveRoom(idx)}
                                                whileHover={{ scale: 1.04, y: -1 }}
                                                whileTap={{ scale: 0.96 }}
                                                className="relative flex flex-col items-center flex-1 min-h-[52px] rounded-xl py-2 px-1 border transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgb(119,82,98)]/40"
                                                style={{
                                                    background: isActive
                                                        ? 'rgba(255,255,255,0.78)'
                                                        : 'rgba(251,247,241,0.45)',
                                                    borderColor: isActive
                                                        ? `${room.accentColor}55`
                                                        : 'rgba(221,202,183,0.3)',
                                                    boxShadow: isActive
                                                        ? `0 4px 20px ${room.glowColor}`
                                                        : 'none',
                                                }}
                                                aria-label={`Navigate to ${room.roomLabel}`}
                                                aria-current={isActive ? 'step' : undefined}
                                            >
                                                {/* Active fill */}
                                                {isActive && (
                                                    <motion.div
                                                        layoutId="nav-fill"
                                                        className="absolute inset-0 rounded-xl"
                                                        style={{
                                                            background: room.glowColor,
                                                            opacity: 0.6,
                                                        }}
                                                        transition={{
                                                            duration: 0.35,
                                                            ease: 'easeInOut',
                                                        }}
                                                    />
                                                )}
                                                <span
                                                    className="relative text-[9px] sm:text-[10px] font-semibold uppercase tracking-wider text-center leading-tight"
                                                    style={{
                                                        color: isActive
                                                            ? 'rgb(62,47,37)'
                                                            : 'rgba(62,47,37,0.42)',
                                                    }}
                                                >
                                                    {room.roomLabel.split(' ').map((word, wi) => (
                                                        <span key={wi} className="block">
                                                            {word}
                                                        </span>
                                                    ))}
                                                </span>
                                                {/* Active underline */}
                                                {isActive && (
                                                    <motion.div
                                                        layoutId="nav-underline"
                                                        className="relative mt-1.5 h-0.5 w-5 rounded-full"
                                                        style={{ background: room.accentColor }}
                                                        transition={{
                                                            duration: 0.35,
                                                            ease: 'easeInOut',
                                                        }}
                                                    />
                                                )}
                                            </motion.button>
                                        );
                                    })}
                                </div>
                            </nav>
                        </div>

                        {/* Caption */}
                        <motion.p
                            initial={{ opacity: 0 }}
                            animate={isInView ? { opacity: 1 } : {}}
                            transition={{ delay: 0.9 }}
                            className="mt-4 text-center text-[11px] tracking-wide"
                            style={{ color: 'rgba(62,47,37,0.4)' }}
                        >
                            Explore each safety pillar in our simulated 3D walkthrough
                        </motion.p>
                    </motion.div>
                </div>
            </div>
        </section>
    );
};

export default FivePillarsSection;
