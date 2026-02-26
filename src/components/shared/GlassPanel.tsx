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
                    {/* Layer 4: Outer Glass Panel with Gradient Border Frame */}
                    <div className="relative rounded-[2rem] w-full">
                        {/* Gradient border frame effect */}
                        <div className="absolute inset-0 rounded-[2rem] p-px">
                            <div
                                className="w-full h-full rounded-[2rem]"
                                style={{
                                    background:
                                        'linear-gradient(135deg, rgba(255,255,255,0.5) 0%, rgba(255,255,255,0.15) 50%, rgba(206, 162, 119, 0.35) 100%)',
                                }}
                            />
                        </div>

                        {/* Glass background with refined layers */}
                        <div
                            className="relative rounded-[2rem] bg-gradient-to-br from-white/45 via-white/30 to-white/40 dark:from-white/12 dark:via-white/6 dark:to-white/18 backdrop-blur-2xl"
                            style={{
                                boxShadow:
                                    '0 25px 50px -12px rgba(0,0,0,0.15), 0 12px 24px -8px rgba(0,0,0,0.1), inset 0 1px 0 rgba(255,255,255,0.4), inset 0 -1px 0 rgba(255,255,255,0.1)',
                            }}
                        >
                            {/* Inner highlight layers */}
                            <div
                                className="absolute inset-0 rounded-[2rem] pointer-events-none"
                                style={{
                                    background:
                                        'radial-gradient(ellipse at 30% 0%, rgba(255,255,255,0.25) 0%, transparent 50%), radial-gradient(ellipse at 70% 100%, rgba(206, 162, 119, 0.08) 0%, transparent 40%)',
                                }}
                            />

                            {/* Subtle texture overlay */}
                            <div
                                className="absolute inset-0 rounded-[2rem] pointer-events-none opacity-30"
                                style={{
                                    backgroundImage:
                                        "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 400 400' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E\")",
                                    opacity: 0.03,
                                }}
                            />

                            <div className="relative z-10 p-8">
                                {/* Layer 5: Inner Glass Panel */}
                                <div className="w-full rounded-[1.5rem] bg-white/20 dark:bg-white/5 backdrop-blur-sm transition-all duration-300 overflow-hidden">
                                    {/* Inner Shimmer */}
                                    <div className="absolute inset-0 bg-gradient-to-br from-white/30 via-transparent to-transparent opacity-50 pointer-events-none" />

                                    <div className="relative z-10 flex flex-col items-center justify-center">
                                        {/* Decorative top accent line */}
                                        {showDecorations && (
                                            <motion.div
                                                className="absolute top-0 inset-x-0 h-px"
                                                initial={{ scaleX: 0 }}
                                                whileInView={{ scaleX: 1 }}
                                                viewport={{ once: true }}
                                                transition={{ duration: 1.5, delay: 0.2 }}
                                                style={{
                                                    background:
                                                        'linear-gradient(90deg, transparent 0%, rgba(139, 92, 246, 0.3) 20%, rgba(206, 162, 119, 0.3) 80%, transparent 100%)',
                                                }}
                                            />
                                        )}

                                        <div className="relative z-10">{children}</div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </motion.div>
    );
};
