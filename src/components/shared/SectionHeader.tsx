import { motion } from 'framer-motion';
import { ReactNode } from 'react';

interface SectionHeaderProps {
    title: string | ReactNode;
    subtitle?: string;
    tag?: string;
    className?: string;
    enableHover?: boolean;
    showTopLine?: boolean;
    showBottomLine?: boolean;
}

const SectionHeader = ({
    title,
    subtitle,
    tag,
    className = '',
    enableHover = true,
    showTopLine = true,
    showBottomLine = true,
}: SectionHeaderProps) => {
    return (
        <motion.div
            className={`relative group inline-block w-full ${className}`}
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            whileHover={
                enableHover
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
                    <motion.div
                        className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent"
                        initial={{ scaleX: 0 }}
                        whileInView={{ scaleX: 1 }}
                        viewport={{ once: true }}
                        transition={{ duration: 1.5, delay: 0.2 }}
                    />

                    <div className="space-y-8 relative">
                        {/* Top decorative line */}
                        {showTopLine && (
                            <motion.div
                                className="h-[1px] w-24 mx-auto bg-primary/40 leading-none mb-6"
                                initial={{ width: 0, opacity: 0 }}
                                whileInView={{ width: 96, opacity: 1 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.8, delay: 0.2 }}
                            />
                        )}

                        {/* Tag */}
                        {tag && (
                            <h2 className="font-sans text-xs font-normal text-primary uppercase tracking-[0.3em] text-center group-hover:scale-105 transition-transform duration-300">
                                {tag}
                            </h2>
                        )}

                        {/* Title */}
                        <h3 className="font-script text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight text-center leading-tight">
                            <span className="text-foreground drop-shadow-sm transition-all duration-300">
                                {title}
                            </span>
                        </h3>

                        {/* Subtitle */}
                        {subtitle && (
                            <motion.p className="text-base sm:text-lg md:text-xl max-w-2xl mx-auto leading-relaxed font-light text-foreground/70 text-center">
                                {subtitle}
                            </motion.p>
                        )}

                        {/* Bottom decorative line */}
                        {showBottomLine && (
                            <motion.div
                                className="h-[1px] w-24 mx-auto bg-primary/40 leading-none mt-6"
                                initial={{ width: 0, opacity: 0 }}
                                whileInView={{ width: 96, opacity: 1 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.8, delay: 0.3 }}
                            />
                        )}
                    </div>
                </div>
            </div>
        </motion.div>
    );
};

export default SectionHeader;
