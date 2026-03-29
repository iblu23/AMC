'use client';

import { type ReactNode } from 'react';
import { motion } from 'framer-motion';
import Image from 'next/image';
import { useIntroAnimations } from '@/hooks/useIntroAnimations';

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

interface IntroGlassPanelProps {
    /** Main heading text (can be JSX) */
    title: ReactNode;
    /** Optional subtitle below the decorative line */
    subtitle?: ReactNode;
    /** Use dangerouslySetInnerHTML for title (e.g. i18n HTML) */
    titleHtml?: string;
    /** Additional className on the outer section wrapper */
    className?: string;
}

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */

const IntroGlassPanel = ({ title, subtitle, titleHtml, className = '' }: IntroGlassPanelProps) => {
    const anim = useIntroAnimations();

    return (
        <div
            className={`max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10 ${className}`}
        >
            <div className="relative max-w-2xl mx-auto">
                {/* Layer 0: Deep ambient glow */}
                {anim.showGlowLayers && (
                    <>
                        <div
                            className="absolute -inset-8 rounded-[3rem] blur-3xl pointer-events-none"
                            style={{
                                background:
                                    'radial-gradient(ellipse at center, rgba(139, 92, 246, 0.15) 0%, rgba(139, 92, 246, 0.05) 40%, transparent 70%)',
                            }}
                        />
                        {/* Layer 1: Secondary warmth glow */}
                        <div
                            className="absolute -inset-4 rounded-[2.5rem] blur-2xl pointer-events-none"
                            style={{
                                background:
                                    'radial-gradient(ellipse at 30% 20%, rgba(206, 162, 119, 0.12) 0%, transparent 50%)',
                            }}
                        />
                    </>
                )}

                {/* Main Glass Panel Container */}
                <motion.div className="relative group" style={anim.gpuStyle} {...anim.entrance(0)}>
                    {/* Layer 2: Purple glass border frame */}
                    <div className="absolute -inset-[20px] rounded-[2rem] bg-gradient-to-r from-primary/[52] via-primary/[38] to-primary/[52] opacity-[0.26] group-hover:opacity-[0.34] transition-opacity duration-300 pointer-events-none" />

                    {/* Inner glow border */}
                    <div className="absolute -inset-[16px] rounded-[1.75rem] border border-primary/[15] pointer-events-none" />

                    <div className="relative rounded-[2rem] overflow-hidden">
                        {/* Gradient border effect */}
                        <div className="absolute inset-0 rounded-[2rem] p-px pointer-events-none">
                            <div
                                className="w-full h-full rounded-[2rem]"
                                style={{
                                    background:
                                        'linear-gradient(135deg, rgba(255,255,255,0.4) 0%, rgba(255,255,255,0.1) 50%, rgba(206, 162, 119, 0.3) 100%)',
                                }}
                            />
                        </div>

                        {/* Glass background */}
                        <div
                            className="relative rounded-[2rem] bg-white/55 dark:bg-white/[0.06]"
                            style={{
                                backdropFilter: 'blur(36px) saturate(1.8) brightness(1.04)',
                                WebkitBackdropFilter: 'blur(36px) saturate(1.8) brightness(1.04)',
                                boxShadow:
                                    '0 8px 40px rgba(0,0,0,0.07), 0 2px 12px rgba(0,0,0,0.04), inset 0 1px 0 rgba(255,255,255,0.55), inset 0 -1px 0 rgba(255,255,255,0.18)',
                            }}
                        >
                            {/* Subtle inner radial highlight */}
                            <div
                                className="absolute inset-0 rounded-[2rem] pointer-events-none"
                                style={{
                                    background:
                                        'radial-gradient(ellipse at 50% 0%, rgba(255,255,255,0.2) 0%, transparent 60%)',
                                }}
                            />

                            {/* Content */}
                            <div className="relative z-10 px-6 py-10 md:px-10 md:py-12">
                                {/* Logo */}
                                <motion.div
                                    className="flex justify-center mb-7"
                                    {...anim.scaleEntrance(0.15)}
                                >
                                    <div className="relative w-11 h-11 md:w-13 md:h-13">
                                        <Image
                                            src="/Kwiatek.png"
                                            alt="Art Medical Center"
                                            fill
                                            className="object-contain p-0.5"
                                            sizes="(max-width: 768px) 44px, 52px"
                                        />
                                        <div
                                            className="absolute inset-0 -z-10 w-full h-full rounded-full blur-xl"
                                            style={{
                                                background:
                                                    'radial-gradient(circle, rgba(139, 92, 246, 0.15) 0%, transparent 70%)',
                                            }}
                                        />
                                    </div>
                                </motion.div>

                                {/* Title */}
                                <motion.h1
                                    className="font-script text-3xl sm:text-4xl md:text-5xl font-semibold tracking-tight leading-[1.2] text-center mb-7"
                                    {...anim.entrance(0.25)}
                                >
                                    {titleHtml ? (
                                        <span
                                            className="text-foreground"
                                            dangerouslySetInnerHTML={{ __html: titleHtml }}
                                        />
                                    ) : (
                                        <span className="text-foreground">{title}</span>
                                    )}
                                </motion.h1>

                                {/* Purple decorative line */}
                                <motion.div
                                    className="flex justify-center mb-7"
                                    {...anim.lineEntrance(0.4)}
                                >
                                    <div
                                        className="h-[2px] w-20 rounded-full"
                                        style={{
                                            background:
                                                'linear-gradient(90deg, transparent 0%, rgba(139, 92, 246, 0.6) 25%, rgba(139, 92, 246, 0.85) 50%, rgba(139, 92, 246, 0.6) 75%, transparent 100%)',
                                        }}
                                    />
                                </motion.div>

                                {/* Subtitle (optional) */}
                                {subtitle && (
                                    <motion.p
                                        className="text-sm sm:text-base md:text-lg max-w-xl mx-auto leading-relaxed text-center"
                                        {...anim.entrance(0.5)}
                                    >
                                        <span className="text-foreground/85">{subtitle}</span>
                                    </motion.p>
                                )}

                                {/* Bottom decorative ornament */}
                                <motion.div
                                    className={`flex justify-center ${subtitle ? 'mt-9' : 'mt-6'}`}
                                    {...anim.fadeEntrance(subtitle ? 0.6 : 0.5)}
                                >
                                    <div className="flex items-center gap-3">
                                        <div className="h-px w-7 bg-gradient-to-r from-transparent to-primary/30" />
                                        <div className="w-1.5 h-1.5 rounded-full bg-primary/40" />
                                        <div className="h-px w-7 bg-gradient-to-l from-transparent to-primary/30" />
                                    </div>
                                </motion.div>
                            </div>
                        </div>
                    </div>
                </motion.div>
            </div>
        </div>
    );
};

export default IntroGlassPanel;
