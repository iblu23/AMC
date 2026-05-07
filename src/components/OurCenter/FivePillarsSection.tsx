'use client';

import { useState, useRef, useMemo } from 'react';
import { motion, AnimatePresence, useInView } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Wifi } from 'lucide-react';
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

// ─── Tech Features Data ───────────────────────────────────────────────────────

interface TechFeature {
    key: string;
    icon: React.JSX.Element;
}

const iconShellClassName =
    'flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl border border-[color:var(--beige-medium-hex,#ddcab7)]/60 bg-[color:var(--beige-pearl-hex,#fbf7f1)]/80 backdrop-blur-md shadow-[0_8px_20px_rgba(123,90,65,0.18)] transition-all duration-300 group-hover/tech:bg-[color:var(--beige-lightest-hex,#f6ede3)]';

const techFeatures: TechFeature[] = [
    {
        key: 'integra',
        icon: (
            <span className={iconShellClassName}>
                <Image
                    src="/tv_2502208.svg"
                    alt="Integra TV"
                    width={32}
                    height={32}
                    className="w-8 h-8 object-contain"
                    unoptimized
                />
            </span>
        ),
    },
    {
        key: 'biocare',
        icon: (
            <span className={iconShellClassName}>
                <Image
                    src="/leaf_5077664.svg"
                    alt="Biocare leaf"
                    width={32}
                    height={32}
                    className="w-8 h-8 object-contain"
                    unoptimized
                />
            </span>
        ),
    },
    {
        key: 'hvac',
        icon: (
            <span className={iconShellClassName}>
                <Image
                    src="/thermometer_176003.svg"
                    alt="HVAC thermometer"
                    width={32}
                    height={32}
                    className="w-8 h-8 object-contain"
                    unoptimized
                />
            </span>
        ),
    },
    {
        key: 'transmission',
        icon: (
            <span className={iconShellClassName}>
                <Wifi className="text-[color:var(--beige-richest-hex,#cea277)]" size={28} />
            </span>
        ),
    },
    {
        key: 'apartment',
        icon: (
            <span className={iconShellClassName}>
                <Image
                    src="/bedroom_12325581.svg"
                    alt="Apartment bedroom"
                    width={32}
                    height={32}
                    className="w-8 h-8 object-contain"
                    unoptimized
                />
            </span>
        ),
    },
];

// ─── Main Section ─────────────────────────────────────────────────────────────

const FivePillarsSection = () => {
    const { t } = useTranslation();
    const sectionRef = useRef<HTMLElement>(null);
    const isInView = useInView(sectionRef, { once: true, amount: 0.1 });
    const [activeRoom, setActiveRoom] = useState(0);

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

                {/* ── Two-column Content grid ── */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 xl:gap-12 items-stretch">
                    {/* ── Left: Safety Pillar cards ── */}
                    <div
                        role="list"
                        aria-label="Five pillars of AMC safety"
                        className="flex flex-col gap-4 h-full"
                    >
                        {PILLAR_ROOMS.map((room, idx) => {
                            return (
                                <motion.div
                                    key={room.pillarKey}
                                    role="listitem"
                                    className="flex-1 group/card"
                                    initial={{ opacity: 0, x: -24 }}
                                    animate={isInView ? { opacity: 1, x: 0 } : {}}
                                    whileHover={{ scale: 1.02, y: -2 }}
                                    transition={{
                                        duration: 0.65,
                                        delay: 0.1 + idx * 0.1,
                                        ease: [0.22, 1, 0.36, 1],
                                    }}
                                >
                                    {/* Card surface */}
                                    <div
                                        className="relative flex items-center gap-5 rounded-[1.5rem] p-5 sm:p-6 h-full min-h-[96px] overflow-hidden transition-all duration-500 hover:shadow-[0_20px_38px_rgba(135,99,72,0.17)] hover:border-[color:var(--beige-rich-hex,#d6b79a)]"
                                        style={{
                                            background: 'linear-gradient(135deg, rgba(251,247,241,0.9) 0%, rgba(246,237,227,0.75) 100%)',
                                            border: '1.5px solid rgba(221,202,183,0.55)',
                                            boxShadow: '0 3px 12px rgba(135,99,72,0.09)',
                                            backdropFilter: 'blur(16px)',
                                        }}
                                    >
                                        {/* Shimmer sweep */}
                                        <motion.div
                                            className="absolute inset-0 pointer-events-none"
                                            style={{
                                                background:
                                                    'linear-gradient(105deg, transparent 40%, rgba(255,245,234,0.65) 50%, transparent 60%)',
                                            }}
                                            initial={{ x: '-100%' }}
                                            whileHover={{ x: '200%' }}
                                            transition={{ duration: 1.5, ease: 'easeInOut' }}
                                        />

                                        {/* Icon shell */}
                                        <div
                                            className="relative flex-shrink-0 flex items-center justify-center rounded-2xl"
                                            style={{
                                                width: 68,
                                                height: 68,
                                                background: 'rgba(251,247,241,0.8)',
                                                border: '1.5px solid rgba(221,202,183,0.45)',
                                                boxShadow: '0 2px 8px rgba(135,99,72,0.1)',
                                            }}
                                        >
                                            <motion.div
                                                animate={{ y: [0, -3, 0] }}
                                                whileHover={{ rotate: 10, scale: 1.08 }}
                                                transition={{
                                                    y: { duration: 3, repeat: Infinity, ease: 'easeInOut', delay: idx * 0.52 },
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
                                                className="text-base sm:text-[17px] font-semibold tracking-tight leading-snug font-[family-name:var(--font-josefin-sans)]"
                                                style={{ color: 'rgb(62,47,37)' }}
                                            >
                                                {t(`ourCenter.safety.pillars.${room.pillarKey}.title`)}
                                            </h3>
                                            <p
                                                className="mt-1.5 text-sm sm:text-[15px] leading-relaxed line-clamp-2 font-[family-name:var(--font-josefin-sans)]"
                                                style={{ color: 'rgba(111,85,66,0.82)' }}
                                            >
                                                {t(`ourCenter.safety.pillars.${room.pillarKey}.desc`)}
                                            </p>
                                        </div>

                                        <div className="absolute top-3 right-3 h-2 w-2 rounded-full bg-[color:var(--beige-richest-hex,#cea277)]/75 shadow-lg shadow-[rgba(206,162,119,0.35)] opacity-0 transition-opacity duration-500 group-hover/card:opacity-100" />
                                    </div>
                                </motion.div>
                            );
                        })}
                    </div>

                    {/* ── Right: Tech Feature Cards ── */}
                    <div className="flex flex-col gap-4 h-full">
                        {techFeatures.map((tech, idx) => (
                            <motion.div
                                key={tech.key}
                                initial={{ opacity: 0, y: 20 }}
                                animate={isInView ? { opacity: 1, y: 0 } : {}}
                                transition={{
                                    duration: 0.5,
                                    delay: 0.6 + idx * 0.08,
                                    ease: [0.22, 1, 0.36, 1],
                                }}
                                whileHover={{ scale: 1.02, y: -2 }}
                                className="group/tech relative"
                            >
                                <div className="relative overflow-hidden rounded-[1.5rem] border border-[color:var(--beige-medium-hex,#ddcab7)]/70 bg-gradient-to-r from-[color:var(--beige-pearl-hex,#fbf7f1)] via-[color:var(--beige-lightest-hex,#f6ede3)] to-[color:var(--beige-light-hex,#e8d9ca)] shadow-[0_14px_30px_rgba(135,99,72,0.12)] hover:shadow-[0_20px_38px_rgba(135,99,72,0.17)] hover:border-[color:var(--beige-rich-hex,#d6b79a)] transition-all duration-500 min-h-[108px] sm:min-h-[116px] p-4 sm:p-5 flex items-center gap-4 sm:gap-5">
                                    <div className="absolute inset-0 bg-gradient-to-r from-[color:var(--beige-pearl-hex,#fbf7f1)]/75 via-[color:var(--beige-lightest-hex,#f6ede3)]/45 to-transparent pointer-events-none" />

                                    <motion.div
                                        animate={{ y: [0, -3, 0] }}
                                        whileHover={{ rotate: 10, scale: 1.08 }}
                                        transition={{
                                            y: { duration: 3, repeat: Infinity, ease: 'easeInOut' },
                                        }}
                                        className="relative z-10"
                                    >
                                        {tech.icon}
                                    </motion.div>

                                    <div className="relative z-10 min-w-0 flex-1">
                                        <h4 className="text-sm font-semibold tracking-tight text-[color:var(--beige-ebony-hex,#3e2f25)] sm:text-base font-[family-name:var(--font-josefin-sans)]">
                                            {t(`ourCenter.innovation.items.${tech.key}.title`)}
                                        </h4>
                                        <p className="mt-1 text-xs leading-relaxed text-[color:var(--beige-dark-hex,#6f5542)]/90 sm:text-sm line-clamp-2 font-[family-name:var(--font-josefin-sans)]">
                                            {t(`ourCenter.innovation.items.${tech.key}.desc`)}
                                        </p>
                                    </div>

                                    <motion.div
                                        className="absolute inset-0 pointer-events-none"
                                        style={{
                                            background:
                                                'linear-gradient(105deg, transparent 40%, rgba(255, 245, 234, 0.65) 50%, transparent 60%)',
                                        }}
                                        initial={{ x: '-100%' }}
                                        whileHover={{ x: '200%' }}
                                        transition={{ duration: 1.5, ease: 'easeInOut' }}
                                    />

                                    <div className="absolute top-3 right-3 h-2 w-2 rounded-full bg-[color:var(--beige-richest-hex,#cea277)]/75 shadow-lg shadow-[rgba(206,162,119,0.35)] opacity-0 transition-opacity duration-500 group-hover/tech:opacity-100" />
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </div>
        </section>
    );
};

export default FivePillarsSection;
