'use client';

import { motion } from 'framer-motion';
import Image from 'next/image';
import { ReactNode } from 'react';

interface HeroSectionProps {
    /**
     * The main headline title
     */
    title: ReactNode;
    /**
     * Optional subtitle displayed below title
     */
    subtitle?: ReactNode;
    /**
     * Optional description text
     */
    description?: ReactNode;
    /**
     * Optional children (CTAs, etc.)
     */
    children?: ReactNode;
    /**
     * Welcome text shown above title (e.g., "WELCOME TO")
     */
    welcomeText?: string;
    /**
     * Additional className overrides
     */
    className?: string;
    /**
     * Whether to show the decorative bottom elements
     */
    showBottomDecor?: boolean;
    /**
     * Whether to show the decorative line below title
     */
    showDivider?: boolean;
    /**
     * Custom logo size
     */
    logoSize?: 'sm' | 'md' | 'lg';
}

export const HeroSection = ({
    title,
    subtitle,
    description,
    children,
    welcomeText,
    className = '',
    showBottomDecor = true,
    showDivider = true,
    logoSize = 'md',
}: HeroSectionProps) => {
    const logoSizes = {
        sm: 'w-8 h-8 md:w-10 md:h-10',
        md: 'w-10 h-10 md:w-12 md:h-12',
        lg: 'w-12 h-12 md:w-14 md:h-14',
    };

    return (
        <section className={`relative pt-12 pb-8 overflow-visible bg-transparent ${className}`}>
            <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
                {/* Outer ambient glow */}
                <div className="relative max-w-2xl mx-auto">
                    {/* Layer 0: Deep ambient glow */}
                    <div
                        className="absolute -inset-6 rounded-[2.5rem] blur-2xl"
                        style={{
                            background:
                                'radial-gradient(ellipse at center, rgba(139, 92, 246, 0.12) 0%, rgba(139, 92, 246, 0.05) 40%, transparent 70%)',
                        }}
                    />

                    {/* Main Glass Panel Container */}
                    <motion.div
                        className="relative group"
                        initial={{ opacity: 0, y: 30 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                    >
                        {/* Glass panel frame with gradient border */}
                        <div className="relative rounded-[1.75rem] overflow-hidden">
                            {/* Gradient border effect */}
                            <div className="absolute inset-0 rounded-[1.75rem] p-px">
                                <div
                                    className="w-full h-full rounded-[1.75rem]"
                                    style={{
                                        background:
                                            'linear-gradient(135deg, rgba(255,255,255,0.4) 0%, rgba(255,255,255,0.1) 50%, rgba(206, 162, 119, 0.3) 100%)',
                                    }}
                                />
                            </div>

                            {/* Glass background layers */}
                            <div
                                className="relative rounded-[1.75rem] bg-gradient-to-br from-white/40 via-white/25 to-white/35 dark:from-white/10 dark:via-white/5 dark:to-white/15 backdrop-blur-xl"
                                style={{
                                    boxShadow:
                                        '0 8px 32px rgba(0,0,0,0.08), inset 0 1px 0 rgba(255,255,255,0.3)',
                                }}
                            >
                                {/* Subtle inner glow */}
                                <div
                                    className="absolute inset-0 rounded-[1.75rem] pointer-events-none"
                                    style={{
                                        background:
                                            'radial-gradient(ellipse at 50% 0%, rgba(255,255,255,0.2) 0%, transparent 60%)',
                                    }}
                                />

                                {/* Content */}
                                <div className="relative z-10 px-6 py-8 md:px-10 md:py-10">
                                    {/* Top decorative element - logo */}
                                    <motion.div
                                        className="flex justify-center mb-6"
                                        initial={{ opacity: 0, scale: 0.8 }}
                                        whileInView={{ opacity: 1, scale: 1 }}
                                        viewport={{ once: true }}
                                        transition={{ duration: 0.5, delay: 0.1 }}
                                    >
                                        <div className={`relative ${logoSizes[logoSize]}`}>
                                            <Image
                                                src="/Kwiatek.png"
                                                alt="Art Medical Center"
                                                fill
                                                className="object-contain p-0.5"
                                                sizes={
                                                    logoSize === 'sm'
                                                        ? '(max-width: 768px) 32px, 40px'
                                                        : logoSize === 'md'
                                                          ? '(max-width: 768px) 40px, 48px'
                                                          : '(max-width: 768px) 48px, 56px'
                                                }
                                            />
                                            {/* Subtle glow behind logo */}
                                            <div
                                                className="absolute inset-0 -z-10 w-full h-full rounded-full blur-lg"
                                                style={{
                                                    background:
                                                        'radial-gradient(circle, rgba(139, 92, 246, 0.15) 0%, transparent 70%)',
                                                }}
                                            />
                                        </div>
                                    </motion.div>

                                    {/* Welcome text */}
                                    {welcomeText && (
                                        <motion.p
                                            className="text-xs sm:text-sm tracking-[0.25em] uppercase mb-5"
                                            initial={{ opacity: 0, y: 20 }}
                                            whileInView={{ opacity: 1, y: 0 }}
                                            viewport={{ once: true }}
                                            transition={{ duration: 0.5, delay: 0.15 }}
                                        >
                                            <span
                                                className="text-transparent bg-clip-text bg-gradient-to-r from-primary/80 via-primary to-primary/80"
                                                style={{ color: 'var(--primary)' }}
                                            >
                                                {welcomeText}
                                            </span>
                                        </motion.p>
                                    )}

                                    {/* Main title */}
                                    <motion.h1
                                        className="font-[family-name:var(--font-poltawski-nowy)] text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight leading-[1.2] text-center mb-5"
                                        initial={{ opacity: 0, y: 20 }}
                                        whileInView={{ opacity: 1, y: 0 }}
                                        viewport={{ once: true }}
                                        transition={{ duration: 0.6, delay: 0.2 }}
                                    >
                                        <span className="text-foreground">{title}</span>
                                    </motion.h1>

                                    {/* Subtitle */}
                                    {subtitle && (
                                        <motion.p
                                            className="text-sm sm:text-base max-w-xl mx-auto leading-relaxed text-center mb-4"
                                            initial={{ opacity: 0, y: 15 }}
                                            whileInView={{ opacity: 1, y: 0 }}
                                            viewport={{ once: true }}
                                            transition={{ duration: 0.5, delay: 0.25 }}
                                        >
                                            <span className="text-foreground/80">{subtitle}</span>
                                        </motion.p>
                                    )}

                                    {/* Decorative line with gradient */}
                                    {showDivider && (
                                        <motion.div
                                            className="flex justify-center mb-5"
                                            initial={{ opacity: 0, scaleX: 0 }}
                                            whileInView={{ opacity: 1, scaleX: 1 }}
                                            viewport={{ once: true }}
                                            transition={{ duration: 0.6, delay: 0.3 }}
                                        >
                                            <div className="h-px w-20 relative overflow-hidden">
                                                <div
                                                    className="absolute inset-0"
                                                    style={{
                                                        background:
                                                            'linear-gradient(90deg, transparent 0%, rgba(139, 92, 246, 0.4) 30%, rgba(206, 162, 119, 0.4) 70%, transparent 100%)',
                                                    }}
                                                />
                                            </div>
                                        </motion.div>
                                    )}

                                    {/* Description */}
                                    {description && (
                                        <motion.p
                                            className="text-sm sm:text-base max-w-xl mx-auto leading-relaxed text-center mb-6"
                                            initial={{ opacity: 0, y: 15 }}
                                            whileInView={{ opacity: 1, y: 0 }}
                                            viewport={{ once: true }}
                                            transition={{ duration: 0.5, delay: 0.35 }}
                                        >
                                            <span className="text-foreground/80">
                                                {description}
                                            </span>
                                        </motion.p>
                                    )}

                                    {/* Children (CTAs, etc.) */}
                                    {children && (
                                        <motion.div
                                            initial={{ opacity: 0, y: 15 }}
                                            whileInView={{ opacity: 1, y: 0 }}
                                            viewport={{ once: true }}
                                            transition={{ duration: 0.5, delay: 0.4 }}
                                        >
                                            {children}
                                        </motion.div>
                                    )}

                                    {/* Bottom decorative element */}
                                    {showBottomDecor && (
                                        <motion.div
                                            className="flex justify-center mt-5"
                                            initial={{ opacity: 0 }}
                                            whileInView={{ opacity: 1 }}
                                            viewport={{ once: true }}
                                            transition={{ duration: 0.4, delay: 0.5 }}
                                        >
                                            <div className="flex items-center gap-2">
                                                <div className="h-px w-5 bg-gradient-to-r from-transparent to-primary/30" />
                                                <div className="w-1 h-1 rounded-full bg-primary/40" />
                                                <div className="h-px w-5 bg-gradient-to-l from-transparent to-primary/30" />
                                            </div>
                                        </motion.div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </motion.div>
                </div>
            </div>
        </section>
    );
};
