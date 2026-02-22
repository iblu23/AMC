import { useRef, useState, memo } from 'react';
import { motion, useInView } from 'framer-motion';
import Image from 'next/image';
import { LUXE, type PhotoEffectProps } from './shared';

export const OrchidBloom = memo(
    ({ src, alt, className = '', onClick, index = 0 }: PhotoEffectProps) => {
        const ref = useRef<HTMLDivElement>(null);
        const isInView = useInView(ref, { once: true, margin: '-50px' });
        const [isHovered, setIsHovered] = useState(false);

        return (
            <motion.div
                ref={ref}
                className={`photo-fx-orchid relative overflow-visible cursor-pointer group ${className}`}
                initial={{ opacity: 0, scale: 0.6, rotate: -3 }}
                animate={isInView ? { opacity: 1, scale: 1, rotate: 0 } : {}}
                transition={{
                    duration: 0.9,
                    delay: index * 0.07,
                    ease: [0.22, 1, 0.36, 1],
                    scale: { type: 'spring', stiffness: 100, damping: 12 },
                }}
                whileHover={{
                    scale: 1.05,
                    rotate: 0.5,
                    transition: { duration: 0.4, ease: 'easeOut' },
                }}
                onMouseEnter={() => setIsHovered(true)}
                onMouseLeave={() => setIsHovered(false)}
                onClick={onClick}
            >
                {/* Petal glow rings — multiple layers blooming out */}
                <div
                    className="absolute -inset-3 rounded-[2rem] transition-all duration-700 -z-10"
                    style={{
                        background: `radial-gradient(ellipse at center, ${LUXE.roseGold}20 0%, ${LUXE.blush}15 30%, transparent 70%)`,
                        transform: isHovered ? 'scale(1.15)' : 'scale(1)',
                        opacity: isHovered ? 1 : 0,
                        filter: 'blur(20px)',
                    }}
                />
                <div
                    className="absolute -inset-6 rounded-[3rem] transition-all duration-1000 -z-20"
                    style={{
                        background: `radial-gradient(ellipse at center, ${LUXE.primary}15 0%, ${LUXE.champagne}10 40%, transparent 70%)`,
                        transform: isHovered ? 'scale(1.25)' : 'scale(1)',
                        opacity: isHovered ? 0.7 : 0,
                        filter: 'blur(30px)',
                    }}
                />

                {/* Main image container */}
                <div className="relative rounded-[1.5rem] overflow-hidden">
                    <Image
                        src={src}
                        alt={alt}
                        className="w-full h-full object-cover transition-all duration-700 ease-out group-hover:scale-[1.08] group-hover:brightness-105"
                        fill
                        sizes="100vw"
                        unoptimized
                    />

                    {/* Warm bloom overlay from center */}
                    <div
                        className="absolute inset-0 pointer-events-none transition-opacity duration-700"
                        style={{
                            background: `radial-gradient(ellipse at 50% 50%, ${LUXE.roseGold}18 0%, transparent 60%)`,
                            opacity: isHovered ? 1 : 0,
                        }}
                    />

                    {/* Dual shimmer streaks */}
                    <div className="photo-fx-dual-shimmer absolute inset-0 pointer-events-none opacity-0 group-hover:opacity-100" />

                    {/* Soft gold inner frame */}
                    <div
                        className="absolute inset-0 rounded-[1.5rem] pointer-events-none transition-all duration-500"
                        style={{
                            boxShadow: isHovered
                                ? `inset 0 0 50px ${LUXE.gold}20, inset 0 0 100px ${LUXE.roseGold}10`
                                : 'inset 0 0 30px rgba(0,0,0,0.08)',
                        }}
                    />

                    {/* Cinematic letterbox gradient */}
                    <div
                        className="absolute inset-x-0 top-0 h-1/6 pointer-events-none transition-opacity duration-500"
                        style={{
                            background: `linear-gradient(to bottom, ${LUXE.deepDark}30 0%, transparent 100%)`,
                            opacity: isHovered ? 0.5 : 0,
                        }}
                    />
                    <div
                        className="absolute inset-x-0 bottom-0 h-1/4 pointer-events-none transition-opacity duration-500"
                        style={{
                            background: `linear-gradient(to top, ${LUXE.deepDark}50 0%, transparent 100%)`,
                            opacity: isHovered ? 0.7 : 0.2,
                        }}
                    />
                </div>

                {/* Animated gradient border ring */}
                <div
                    className="photo-fx-conic-border absolute -inset-[2px] rounded-[1.6rem] pointer-events-none transition-opacity duration-500"
                    style={{ opacity: isHovered ? 0.8 : 0 }}
                />
            </motion.div>
        );
    }
);
OrchidBloom.displayName = 'OrchidBloom';

export default OrchidBloom;
