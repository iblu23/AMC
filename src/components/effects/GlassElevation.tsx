import { useRef, useState, memo } from 'react';
import { motion, useInView } from 'framer-motion';
import Image from 'next/image';
import { LUXE, type PhotoEffectProps } from './shared';

export const GlassElevation = memo(
    ({ src, alt, className = '', onClick, index = 0 }: PhotoEffectProps) => {
        const ref = useRef<HTMLDivElement>(null);
        const isInView = useInView(ref, { once: true, margin: '-50px' });
        const [isHovered, setIsHovered] = useState(false);

        return (
            <motion.div
                ref={ref}
                className={`photo-fx-glass relative overflow-visible cursor-pointer group ${className}`}
                initial={{ opacity: 0, y: 50, scale: 0.9 }}
                animate={isInView ? { opacity: 1, y: 0, scale: 1 } : {}}
                transition={{ duration: 0.7, delay: index * 0.05, ease: [0.22, 1, 0.36, 1] }}
                onMouseEnter={() => setIsHovered(true)}
                onMouseLeave={() => setIsHovered(false)}
                onClick={onClick}
            >
                {/* Background blur card (depth layer behind) */}
                <div
                    className="absolute inset-2 rounded-2xl transition-all duration-500 -z-10"
                    style={{
                        background: `linear-gradient(135deg, ${LUXE.champagne}40, ${LUXE.blush}30)`,
                        backdropFilter: 'blur(20px)',
                        transform: isHovered
                            ? 'translate(8px, 8px) rotate(2deg)'
                            : 'translate(4px, 4px)',
                        opacity: isHovered ? 0.6 : 0.3,
                    }}
                />

                {/* Main glass card */}
                <div
                    className="relative overflow-hidden rounded-2xl transition-all duration-500"
                    style={{
                        boxShadow: isHovered
                            ? `0 20px 40px -10px ${LUXE.primary}35, 0 0 0 1px ${LUXE.primary}20`
                            : `0 4px 10px -4px ${LUXE.primary}15, 0 0 0 1px ${LUXE.primary}10`,
                        transform: isHovered ? 'translateY(-4px)' : 'none',
                    }}
                >
                    <Image
                        src={src}
                        alt={alt}
                        className="w-full h-full object-cover transition-all duration-700 ease-out group-hover:scale-[1.08]"
                        fill
                        sizes="100vw"
                        unoptimized
                    />

                    {/* Frosted glass overlay strip at bottom */}
                    <div
                        className="absolute bottom-0 left-0 right-0 transition-all duration-500 pointer-events-none"
                        style={{
                            height: isHovered ? '35%' : '0%',
                            background: `linear-gradient(to top, ${LUXE.cream}90 0%, ${LUXE.cream}60 40%, transparent 100%)`,
                            backdropFilter: 'blur(12px)',
                        }}
                    />

                    {/* Inner glow */}
                    <div
                        className="absolute inset-0 pointer-events-none rounded-2xl transition-opacity duration-500"
                        style={{
                            boxShadow: `inset 0 0 40px ${LUXE.primary}15`,
                            opacity: isHovered ? 1 : 0,
                        }}
                    />

                    {/* Diamond shimmer */}
                    <div className="photo-fx-diamond-shimmer absolute inset-0 pointer-events-none opacity-0 group-hover:opacity-100" />
                </div>
            </motion.div>
        );
    }
);
GlassElevation.displayName = 'GlassElevation';

export default GlassElevation;
