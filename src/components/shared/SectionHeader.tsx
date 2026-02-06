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
                          scale: 1.01,
                          y: -2,
                          transition: { duration: 0.3, ease: 'easeOut' },
                      }
                    : undefined
            }
        >
            {/* Layer 1: Glow effect */}
            <div className="absolute -inset-1 rounded-[1.25rem] blur-lg group-hover:blur-xl transition-all duration-300" style={{ background: `linear-gradient(135deg, var(--glow-color-1-hex) 0%, var(--glow-color-2-hex) 100%)`, opacity: 'var(--glow-opacity, 0.35)' }} />

            {/* Layer 2: Gradient border */}
            <div className="absolute -inset-[1px] bg-gradient-to-r from-primary via-accent to-warm dark:from-accent dark:via-primary dark:to-warm rounded-[1.25rem] opacity-30 group-hover:opacity-60 group-hover:shadow-2xl transition-all duration-300" />

            {/* Layer 3: Main panel */}
            <div className="relative overflow-hidden rounded-[1.25rem] surface-elevated shadow-xl group-hover:shadow-2xl transition-all duration-300">
                <div className="relative z-10 flex flex-col items-center justify-center p-3 md:p-4">
                    {/* Layer 4: Interior Glass Panel */}
                    <div className="w-full rounded-[1rem] surface-glass p-4 sm:p-5 shadow-xl group-hover:shadow-2xl transition-all duration-300 overflow-hidden">
                        <div className="relative z-10 space-y-3">
                            {/* Top decorative line */}
                            {showTopLine && (
                                <motion.div
                                    className="h-[2px] w-20 mx-auto"
                                    style={{
                                        background:
                                            'linear-gradient(90deg, transparent 0%, var(--line-color-1-hex) 30%, var(--line-color-2-hex) 70%, transparent 100%)',
                                    }}
                                    initial={{ width: 0, opacity: 0 }}
                                    whileInView={{ width: 80, opacity: 1 }}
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
                                <span className="text-slate-600 dark:text-slate-400 drop-shadow-sm transition-all duration-300">
                                    {title}
                                </span>
                            </h3>

                            {/* Subtitle */}
                            {subtitle && (
                                <motion.p className="text-sm sm:text-base md:text-lg max-w-2xl mx-auto leading-relaxed subpixel-antialiased text-center">
                                    <span className="text-slate-600 dark:text-slate-400 drop-shadow-sm font-medium">
                                        {subtitle}
                                    </span>
                                </motion.p>
                            )}

                            {/* Bottom decorative line */}
                            {showBottomLine && (
                                <motion.div
                                    className="h-[2px] w-20 mx-auto"
                                    style={{
                                        background:
                                            'linear-gradient(90deg, transparent 0%, var(--line-color-2-hex) 30%, var(--line-color-1-hex) 70%, transparent 100%)',
                                    }}
                                    initial={{ width: 0, opacity: 0 }}
                                    whileInView={{ width: 80, opacity: 1 }}
                                    viewport={{ once: true }}
                                    transition={{ duration: 0.8, delay: 0.3 }}
                                />
                            )}
                        </div>

                        {/* Shimmer effect inside panel */}
                        <motion.div
                            className="absolute inset-0 pointer-events-none"
                            style={{
                                background:
                                    'linear-gradient(105deg, transparent 40%, rgba(255,255,255,0.15) 50%, transparent 60%)',
                            }}
                            initial={{ x: '-100%' }}
                            whileInView={{ x: '200%' }}
                            viewport={{ once: true }}
                            transition={{
                                duration: 1.5,
                                delay: 0.5,
                                ease: 'easeInOut',
                            }}
                        />
                    </div>
                </div>
            </div>
        </motion.div>
    );
};

export default SectionHeader;
