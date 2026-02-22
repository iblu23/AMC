import { useRef, useState, useEffect, memo } from 'react';
import { motion, useInView } from 'framer-motion';
import Image from 'next/image';
import { LUXE, type PhotoEffectProps } from './shared';

export const LiquidMorph = memo(
    ({ src, alt, className = '', onClick, index = 0 }: PhotoEffectProps) => {
        const ref = useRef<HTMLDivElement>(null);
        const isInView = useInView(ref, { once: true, margin: '-50px' });
        const [isHovered, setIsHovered] = useState(false);

        // Cycle through organic shapes
        const shapes = [
            '30% 70% 70% 30% / 30% 30% 70% 70%',
            '60% 40% 30% 70% / 60% 30% 70% 40%',
            '40% 60% 60% 40% / 50% 60% 40% 50%',
            '50% 50% 50% 50% / 50% 50% 50% 50%',
        ];

        const [shapeIndex, setShapeIndex] = useState(0);

        useEffect(() => {
            if (!isHovered) {
                setShapeIndex(3); // Reset to circle
                return;
            }
            const interval = setInterval(() => {
                setShapeIndex((prev) => (prev + 1) % shapes.length);
            }, 1800);
            return () => clearInterval(interval);
        }, [isHovered, shapes.length]);

        return (
            <motion.div
                ref={ref}
                className={`photo-fx-liquid relative overflow-visible cursor-pointer group ${className}`}
                initial={{ opacity: 0, y: 40 }}
                animate={isInView ? { opacity: 1, y: 0 } : {}}
                transition={{ duration: 0.6, delay: index * 0.05, ease: [0.22, 1, 0.36, 1] }}
                onMouseEnter={() => setIsHovered(true)}
                onMouseLeave={() => setIsHovered(false)}
                onClick={onClick}
            >
                {/* Morphing container */}
                <div
                    className="relative overflow-hidden transition-all duration-[1200ms] ease-in-out"
                    style={{
                        borderRadius: isHovered ? shapes[shapeIndex] : '1.5rem',
                    }}
                >
                    <Image
                        src={src}
                        alt={alt}
                        className="w-full h-full object-cover transition-all duration-700 ease-out group-hover:scale-110 group-hover:saturate-[1.1]"
                        fill
                        sizes="100vw"
                        unoptimized
                    />

                    {/* Liquid shimmer effect */}
                    <div
                        className="absolute inset-0 pointer-events-none transition-opacity duration-500"
                        style={{
                            background: `
                            radial-gradient(ellipse at 30% 20%, ${LUXE.gold}20 0%, transparent 50%),
                            radial-gradient(ellipse at 70% 80%, ${LUXE.teal}15 0%, transparent 50%)
                        `,
                            opacity: isHovered ? 1 : 0,
                        }}
                    />

                    {/* Warm vignette */}
                    <div
                        className="absolute inset-0 pointer-events-none"
                        style={{
                            background: `radial-gradient(ellipse at center, transparent 40%, ${LUXE.deepDark}40 100%)`,
                            opacity: 0.3,
                        }}
                    />

                    {/* Shimmer */}
                    <div className="photo-fx-shimmer-sweep absolute inset-0 pointer-events-none opacity-0 group-hover:opacity-100" />
                </div>

                {/* Morphing glow shadow */}
                <div
                    className="absolute inset-0 -z-10 transition-all duration-[1200ms] ease-in-out"
                    style={{
                        borderRadius: isHovered ? shapes[shapeIndex] : '1.5rem',
                        boxShadow: isHovered
                            ? `0 20px 50px -10px ${LUXE.primary}45, 0 0 30px ${LUXE.roseGold}20`
                            : `0 5px 15px -5px ${LUXE.primary}20`,
                        transform: 'translateY(4px)',
                    }}
                />
            </motion.div>
        );
    }
);
LiquidMorph.displayName = 'LiquidMorph';

export default LiquidMorph;
