import { motion } from 'framer-motion';
import { ReactNode } from 'react';

interface GlassPanelProps {
    children: ReactNode;
    className?: string;
    animate?: boolean;
    showDecorations?: boolean;
}

export const GlassPanel = ({
    children,
    className = '',
    animate = true,
    showDecorations = true,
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
                          scale: 1.005,
                          y: -4,
                          transition: { duration: 0.4, ease: 'easeOut' },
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
                className="absolute -inset-4 rounded-[2.5rem] blur-2xl group-hover:blur-3xl transition-all duration-500"
                style={{
                    background:
                        'linear-gradient(135deg, var(--glow-color-1-hex) 0%, var(--glow-color-2-hex) 100%)',
                    opacity: '0.2',
                }}
            />

            {/* Layer 2: Gradient border */}
            <div
                className="absolute -inset-[1px] bg-gradient-to-r from-primary to-accent dark:from-accent dark:to-primary opacity-30 group-hover:opacity-60 group-hover:shadow-2xl transition-all duration-300"
                style={{ borderRadius: 'var(--glass-radius, 2rem)' }}
            />

            {/* Layer 3: Main panel */}
            <div
                className="relative overflow-hidden bg-gradient-medical shadow-xl border border-primary/10 group-hover:shadow-2xl transition-all duration-300"
                style={{ borderRadius: 'var(--glass-radius, 2rem)' }}
            >
                <div className="relative z-10 flex flex-col items-center justify-center p-2">
                    {/* Layer 4: Outer Glass Panel (Hero Icon Panel Style) */}
                    <div
                        className="relative bg-white/30 dark:bg-white/5 backdrop-blur-md shadow-xl border border-white/20 p-2 w-full"
                        style={{ borderRadius: 'var(--glass-radius, 2rem)' }}
                    >
                        {/* Layer 5: Inner Glass Panel */}
                        <div
                            className="w-full bg-white/40 dark:bg-black/20 backdrop-blur-sm p-8 transition-all duration-300 overflow-hidden"
                            style={{ borderRadius: 'calc(var(--glass-radius, 2rem) * 0.75)' }}
                        >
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
