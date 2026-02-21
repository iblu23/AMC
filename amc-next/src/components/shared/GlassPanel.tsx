'use client';

import { motion } from 'framer-motion';
import { ReactNode } from 'react';

interface GlassPanelProps {
    children: ReactNode;
    className?: string;
    animate?: boolean;
    showDecorations?: boolean;
    hoverScale?: number;
    hoverY?: number;
}

export const GlassPanel = ({
    children,
    className = '',
    animate = true,
    showDecorations = true,
    hoverScale = 1.005,
    hoverY = -4,
}: GlassPanelProps) => {
    return (
        <motion.div
            className={`relative group w-full ${className}`}
            initial={animate ? { opacity: 0, y: 30 } : undefined}
            whileInView={animate ? { opacity: 1, y: 0 } : undefined}
            viewport={animate ? { once: true } : undefined}
            transition={animate ? { duration: 0.8, ease: [0.22, 1, 0.36, 1] } : undefined}
            whileHover={
                animate
                    ? {
                          scale: hoverScale,
                          y: hoverY,
                          transition: { duration: 0.3, ease: 'easeOut' },
                      }
                    : undefined
            }
            style={{ willChange: 'transform' }}
        >
            {/* Layer 0: Beige glow (behind purple) */}
            <div
                className="absolute -inset-6 rounded-[2.5rem] blur-3xl group-hover:blur-[3.5rem] transition-all duration-700"
                style={{
                    background:
                        'linear-gradient(135deg, var(--beige-iris-hex, #ede8f5) 0%, var(--beige-cashmere-hex, #f0e8ef) 50%, var(--beige-richest-hex, #cea277) 100%)',
                    opacity: '0.18',
                }}
            />

            {/* Layer 1: Purple glow effect */}
            <div
                className="absolute -inset-1 rounded-[1.25rem] blur-lg group-hover:blur-xl transition-all duration-300"
                style={{
                    background:
                        'linear-gradient(135deg, var(--glow-color-1-hex) 0%, var(--glow-color-2-hex) 100%)',
                    opacity: 'var(--glow-opacity, 0.35)',
                }}
            />

            {/* Layer 3: Main panel */}
            <div className="relative overflow-hidden rounded-[1.25rem] bg-gradient-medical shadow-xl border border-primary/10 group-hover:shadow-2xl transition-all duration-300">
                <div className="relative z-10 flex flex-col items-center justify-center p-3 md:p-4">
                    {/* Layer 4: Outer Glass Panel (Hero Icon Panel Style) */}
                    <div className="relative rounded-[2rem] bg-white/30 dark:bg-white/5 backdrop-blur-md shadow-xl border border-white/20 p-2 w-full">
                        {/* Layer 5: Inner Glass Panel */}
                        <div className="w-full rounded-[1.5rem] bg-white/40 dark:bg-black/20 backdrop-blur-sm p-8 transition-all duration-300 overflow-hidden">
                            {/* Inner Shimmer */}
                            <div className="absolute inset-0 bg-gradient-to-br from-white/40 via-transparent to-transparent opacity-50 pointer-events-none" />

                            <div className="relative z-10 flex flex-col items-center justify-center">
                                {/* Decorative top accent line */}
                                {showDecorations && (
                                    <motion.div
                                        className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent"
                                        initial={{ scaleX: 0 }}
                                        whileInView={{ scaleX: 1 }}
                                        viewport={{ once: true }}
                                        transition={{ duration: 1.5, delay: 0.2 }}
                                    />
                                )}

                                <div className="relative z-10">{children}</div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </motion.div>
    );
};
