'use client';

import { useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import Image from 'next/image';

const FounderSection = () => {
    const sectionRef = useRef<HTMLElement>(null);
    const isInView = useInView(sectionRef, { once: true, amount: 0.2 });

    return (
        <section
            ref={sectionRef}
            data-bp="founder"
            className="py-12 overflow-hidden bg-transparent"
        >
            <div className="max-w-[1600px] mx-auto px-4 sm:px-12 lg:px-20 xl:px-32">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
                    {/* Left Column — Featured Gallery Placeholder */}
                    <div className="lg:col-span-7 flex flex-col">
                        <motion.div
                            initial={{ opacity: 0, y: 30 }}
                            animate={isInView ? { opacity: 1, y: 0 } : {}}
                            transition={{
                                duration: 0.8,
                                ease: [0.22, 1, 0.36, 1],
                            }}
                            className="relative group h-full"
                        >
                            {/* Outer glow */}
                            <div
                                className="absolute -inset-4 rounded-[2.5rem] blur-2xl group-hover:blur-3xl transition-all duration-700 -z-10"
                                style={{
                                    background:
                                        'linear-gradient(135deg, rgba(139, 92, 246, 0.08) 0%, rgba(206, 162, 119, 0.06) 50%, rgba(255, 255, 255, 0.04) 100%)',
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
                            <div className="relative overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-white/35 via-white/20 to-white/30 dark:from-white/06 dark:via-white/03 dark:to-white/05 backdrop-blur-[20px] shadow-xl border border-white/15 dark:border-white/04 transition-all duration-500 h-full min-h-[480px] lg:min-h-[540px] flex items-center justify-center">
                                {/* Inner shimmer */}
                                <div className="absolute inset-0 bg-gradient-to-br from-white/20 via-transparent to-transparent opacity-15 pointer-events-none" />

                                <div className="relative z-10 text-center px-8 py-12">
                                    {/* Gallery placeholder */}
                                    <div className="w-24 h-24 mx-auto mb-4 rounded-full border-2 border-dashed border-primary/20 flex items-center justify-center">
                                        <svg
                                            xmlns="http://www.w3.org/2000/svg"
                                            width="32"
                                            height="32"
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="1.5"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            className="text-primary/30"
                                        >
                                            <rect
                                                width="18"
                                                height="18"
                                                x="3"
                                                y="3"
                                                rx="2"
                                                ry="2"
                                            />
                                            <circle cx="9" cy="9" r="2" />
                                            <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
                                        </svg>
                                    </div>
                                    <p className="text-xs uppercase tracking-[0.2em] text-foreground/30 font-medium">
                                        Galeria zdjęć
                                    </p>
                                </div>
                            </div>
                        </motion.div>
                    </div>

                    {/* Right Column — Founder Info Glass Panel */}
                    <div className="lg:col-span-5 flex flex-col">
                        {/* Glass Panel Header — matching video-safety lower header pattern */}
                        <motion.div
                            initial={{ opacity: 0, y: 30 }}
                            animate={isInView ? { opacity: 1, y: 0 } : {}}
                            transition={{
                                duration: 0.8,
                                ease: [0.22, 1, 0.36, 1],
                            }}
                            className="relative group h-full"
                        >
                            {/* Outer glow */}
                            <div
                                className="absolute -inset-4 rounded-[2.5rem] blur-2xl group-hover:blur-3xl transition-all duration-700 -z-10"
                                style={{
                                    background:
                                        'linear-gradient(135deg, rgba(139, 92, 246, 0.08) 0%, rgba(206, 162, 119, 0.06) 50%, rgba(255, 255, 255, 0.04) 100%)',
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
                            <div className="relative rounded-[2.5rem] bg-gradient-to-br from-white/35 via-white/20 to-white/30 dark:from-white/08 dark:via-white/04 dark:to-white/06 backdrop-blur-[20px] shadow-xl border border-white/15 dark:border-white/05 transition-all duration-500 overflow-hidden h-full">
                                {/* Inner shimmer */}
                                <div className="absolute inset-0 bg-gradient-to-br from-white/20 via-transparent to-transparent opacity-20 pointer-events-none" />

                                {/* Header content */}
                                <div className="relative z-10 px-6 sm:px-8 py-8 sm:py-10 space-y-5 flex flex-col justify-center h-full">
                                    {/* Tag line */}
                                    <motion.div
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={isInView ? { opacity: 1, y: 0 } : {}}
                                        transition={{ duration: 0.6, delay: 0.15 }}
                                        className="flex items-center justify-center gap-3"
                                    >
                                        <div className="h-px w-8 bg-gradient-to-r from-transparent to-primary/20" />
                                        <span className="text-xs uppercase tracking-[0.2em] text-foreground/40 font-medium text-center">
                                            Założyciel &amp; Właściciel
                                        </span>
                                        <div className="h-px w-8 bg-gradient-to-l from-transparent to-primary/20" />
                                    </motion.div>

                                    {/* Title */}
                                    <motion.h3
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
                                            dr n. med Artur Śliwiński
                                        </span>
                                    </motion.h3>

                                    {/* Decorative divider */}
                                    <motion.div
                                        initial={{ scaleX: 0 }}
                                        animate={isInView ? { scaleX: 1 } : {}}
                                        transition={{ duration: 1.2, delay: 0.35 }}
                                        className="flex justify-center"
                                    >
                                        <div
                                            className="h-[2px] w-16 rounded-full"
                                            style={{
                                                background:
                                                    'linear-gradient(90deg, transparent 0%, rgba(139, 92, 246, 0.5) 25%, rgba(139, 92, 246, 0.7) 50%, rgba(139, 92, 246, 0.5) 75%, transparent 100%)',
                                            }}
                                        />
                                    </motion.div>

                                    {/* Body text */}
                                    <motion.div
                                        initial={{ opacity: 0, y: 15 }}
                                        animate={isInView ? { opacity: 1, y: 0 } : {}}
                                        transition={{
                                            duration: 0.7,
                                            delay: 0.4,
                                            ease: [0.22, 1, 0.36, 1],
                                        }}
                                        className="space-y-4"
                                    >
                                        <h2 className="text-lg sm:text-xl md:text-2xl leading-snug text-black dark:text-white text-center font-extrabold tracking-tight">
                                            Zapraszamy do AMC Art Medical Center – prywatnego
                                            centrum medycznego, które w całości zostało
                                            zaprojektowane i wygotowane zgodnie z najnowszymi
                                            standardami szpitalnymi oraz międzynarodowymi
                                            standardami bezpieczeństwa.
                                        </h2>
                                        <p className="text-lg sm:text-xl leading-relaxed text-black dark:text-white text-center font-bold">
                                            Centrum Chirurgii Plastycznej - AMC ART MEDICAL CENTER w
                                            Szczecinie prowadzona przez dr n. med Artura
                                            Śliwińskiego.
                                        </p>
                                        <p className="text-lg sm:text-xl leading-relaxed text-black dark:text-white text-center font-bold">
                                            Konsultant w zakresie chirurgii plastycznej i
                                            rekonstrukcyjnej w Zachodniopomorskim Centrum Onkologii
                                            w Szczecinie gdzie wykonuje głównie zabiegi operacyjne
                                            rekonstrukcji piersi w ramach kontraktu z NFZ.
                                        </p>
                                        <p className="text-lg sm:text-xl leading-relaxed text-black dark:text-white text-center font-bold">
                                            Ordynator Oddziału Chirurgii Plastycznej 109 Szpitala
                                            Wojskowego w Szczecinie w latach 2010-2012.
                                        </p>
                                    </motion.div>

                                    {/* Premium name & signature */}
                                    <motion.div
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={isInView ? { opacity: 1, y: 0 } : {}}
                                        transition={{
                                            duration: 0.7,
                                            delay: 0.55,
                                            ease: [0.22, 1, 0.36, 1],
                                        }}
                                        className="flex flex-col items-center gap-3 pt-2"
                                    >
                                        <p className="font-script text-lg sm:text-xl md:text-2xl font-semibold tracking-tight text-center">
                                            <span className="bg-gradient-to-r from-foreground via-foreground/80 to-foreground bg-clip-text text-transparent">
                                                Dr n. med. Artur Śliwiński
                                            </span>
                                        </p>
                                        <div className="relative w-[180px] h-[60px] sm:w-[220px] sm:h-[72px]">
                                            <Image
                                                src="/signature.png"
                                                alt="Podpis dr Artura Śliwińskiego"
                                                fill
                                                className="object-contain dark:invert"
                                                sizes="220px"
                                            />
                                        </div>
                                    </motion.div>

                                    {/* Bottom ornament */}
                                    <motion.div
                                        initial={{ opacity: 0 }}
                                        animate={isInView ? { opacity: 1 } : {}}
                                        transition={{ duration: 0.6, delay: 0.55 }}
                                        className="flex justify-center pt-2"
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className="h-px w-7 bg-gradient-to-r from-transparent to-primary/30" />
                                            <div className="w-1.5 h-1.5 rounded-full bg-primary/40" />
                                            <div className="h-px w-7 bg-gradient-to-l from-transparent to-primary/30" />
                                        </div>
                                    </motion.div>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                </div>
            </div>
        </section>
    );
};

export default FounderSection;
