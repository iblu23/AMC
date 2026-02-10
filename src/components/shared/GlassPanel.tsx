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
            {/* Layer 1: Glow effect — matches Hero */}
            <div className="absolute -inset-4 rounded-[2.5rem] blur-2xl group-hover:blur-3xl transition-all duration-500" style={{ background: 'linear-gradient(135deg, var(--glow-color-1-hex) 0%, var(--glow-color-2-hex) 100%)', opacity: '0.2' }} />

            {/* Layer 2: Glass Panel Container — matches Hero */}
            <div className="relative rounded-[2rem] bg-white/40 dark:bg-black/20 backdrop-blur-xl shadow-2xl border border-white/40 dark:border-white/10 transition-all duration-500 overflow-hidden">

                {/* Inner Shimmer — matches Hero */}
                <div className="absolute inset-0 bg-gradient-to-br from-white/40 via-transparent to-transparent opacity-50 pointer-events-none" />

                <div className="relative z-10 flex flex-col items-center justify-center px-6 py-10 sm:px-10 sm:py-12 md:py-16">

                    {/* Decorative top accent line — matches Hero */}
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
        </motion.div>
    );
};
