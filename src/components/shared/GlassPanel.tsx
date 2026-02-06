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
                          scale: 1.01,
                          y: -2,
                          transition: { duration: 0.3, ease: 'easeOut' },
                      }
                    : undefined
            }
        >
            <div className="absolute -inset-1 bg-gradient-to-r from-[#B29B89]/20 via-[#c4ad9d]/20 to-[#a08a78]/20 rounded-[1.25rem] blur-lg opacity-75 group-hover:opacity-100 group-hover:blur-xl transition-all duration-300" />

            <div className="absolute -inset-[1px] bg-gradient-to-r from-[#B29B89] via-[#c4ad9d] to-[#a08a78] dark:from-[#c4ad9d] dark:via-[#B29B89] dark:to-[#a08a78] rounded-[1.25rem] opacity-30 group-hover:opacity-60 group-hover:shadow-2xl transition-all duration-300" />

            <div className="relative overflow-hidden rounded-[1.25rem] bg-gradient-medical shadow-xl border border-[#B29B89]/10 group-hover:shadow-2xl transition-all duration-300">
                <div className="relative z-10 flex flex-col items-center justify-center p-3 md:p-4">
                    <div className="w-full rounded-[1rem] border border-white/40 dark:border-white/10 bg-white/40 dark:bg-slate-900/40 p-4 sm:p-5 backdrop-blur-xl shadow-xl group-hover:bg-white/50 dark:group-hover:bg-slate-900/50 transition-all duration-300 overflow-hidden">
                        <div className="relative z-10">{children}</div>

                        {showDecorations && (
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
                        )}
                    </div>
                </div>
            </div>
        </motion.div>
    );
};
