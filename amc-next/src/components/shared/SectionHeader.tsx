'use client';

import { motion } from 'framer-motion';
import { ReactNode } from 'react';
import { LuxuryDivider } from './LuxuryDivider';
import { GlassPanel } from './GlassPanel';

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
        <GlassPanel
            className={`inline-block w-full ${className}`}
            showDecorations={true}
            animate={enableHover}
            hoverScale={1.01}
            hoverY={-2}
        >
            <div className="relative z-10 flex flex-col items-center justify-center w-full">
                <div className="space-y-8 relative w-full">
                                    {/* Top decorative line */}
                                    {showTopLine && (
                                        <div className="mb-6">
                                            <LuxuryDivider
                                                variant="diamond"
                                                delay={0.2}
                                                width={200}
                                            />
                                        </div>
                                    )}

                                    {/* Tag */}
                                    {tag && (
                                        <p className="font-sans text-xs font-normal text-primary uppercase tracking-[0.08em] text-center group-hover:scale-105 transition-transform duration-300">
                                            {tag}
                                        </p>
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
                                        <div className="mt-6">
                                            <LuxuryDivider
                                                variant="diamond"
                                                delay={0.3}
                                                width={200}
                                            />
                                        </div>
                                    )}
                </div>
            </div>
        </GlassPanel>
    );
};

export default SectionHeader;
