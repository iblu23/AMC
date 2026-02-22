import { useRef, useState, useCallback, memo } from 'react';
import { motion, useInView } from 'framer-motion';
import Image from 'next/image';
import { LUXE, type PhotoEffectProps } from './shared';

export const PrismHover = memo(
    ({ src, alt, className = '', onClick, index = 0 }: PhotoEffectProps) => {
        const ref = useRef<HTMLDivElement>(null);
        const isInView = useInView(ref, { once: true, margin: '-50px' });
        const [isHovered, setIsHovered] = useState(false);
        const [mousePos, setMousePos] = useState({ x: 50, y: 50 });

        const handleMouseMove = useCallback((e: React.MouseEvent) => {
            if (!ref.current) return;
            const rect = ref.current.getBoundingClientRect();
            setMousePos({
                x: ((e.clientX - rect.left) / rect.width) * 100,
                y: ((e.clientY - rect.top) / rect.height) * 100,
            });
        }, []);

        return (
            <motion.div
                ref={ref}
                className={`photo-fx-prism relative overflow-hidden rounded-2xl cursor-pointer group ${className}`}
                initial={{ opacity: 0, x: index % 2 === 0 ? -30 : 30, scale: 0.9 }}
                animate={isInView ? { opacity: 1, x: 0, scale: 1 } : {}}
                transition={{ duration: 0.7, delay: index * 0.06, ease: [0.22, 1, 0.36, 1] }}
                onMouseMove={handleMouseMove}
                onMouseEnter={() => setIsHovered(true)}
                onMouseLeave={() => setIsHovered(false)}
                onClick={onClick}
                whileHover={{ scale: 1.04, transition: { duration: 0.3 } }}
            >
                <Image
                    src={src}
                    alt={alt}
                    className="w-full h-full object-cover transition-all duration-700 ease-out group-hover:scale-[1.12]"
                    fill
                    sizes="100vw"
                    unoptimized
                />

                {/* Prismatic color shift overlay */}
                <div
                    className="absolute inset-0 pointer-events-none transition-opacity duration-500 mix-blend-soft-light"
                    style={{
                        background: `
                        radial-gradient(circle at ${mousePos.x}% ${mousePos.y}%, ${LUXE.roseGold}40 0%, transparent 40%),
                        radial-gradient(circle at ${100 - mousePos.x}% ${100 - mousePos.y}%, ${LUXE.teal}30 0%, transparent 40%),
                        radial-gradient(circle at ${mousePos.x}% ${100 - mousePos.y}%, ${LUXE.gold}25 0%, transparent 35%)
                    `,
                        opacity: isHovered ? 1 : 0,
                    }}
                />

                {/* Rainbow refraction edge */}
                <div
                    className="absolute inset-0 pointer-events-none transition-opacity duration-600"
                    style={{
                        background: `conic-gradient(from ${mousePos.x * 3.6}deg at ${mousePos.x}% ${mousePos.y}%, 
                        ${LUXE.roseGold}20 0deg, ${LUXE.gold}15 60deg, ${LUXE.teal}15 120deg, 
                        ${LUXE.champagne}20 180deg, ${LUXE.light}15 240deg, ${LUXE.roseGold}20 360deg)`,
                        opacity: isHovered ? 0.6 : 0,
                        mixBlendMode: 'overlay',
                    }}
                />

                {/* Warm vignette */}
                <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                        background: `radial-gradient(ellipse at center, transparent 50%, ${LUXE.deepDark}45 100%)`,
                        opacity: isHovered ? 0.6 : 0.3,
                    }}
                />

                {/* Diamond shimmer */}
                <div className="photo-fx-diamond-shimmer absolute inset-0 pointer-events-none opacity-0 group-hover:opacity-100" />

                {/* Outer glow */}
                <div
                    className="absolute -inset-1 rounded-2xl -z-10 transition-all duration-500"
                    style={{
                        boxShadow: isHovered
                            ? `0 20px 50px -10px ${LUXE.primary}40, 0 0 40px ${LUXE.teal}15`
                            : 'none',
                    }}
                />
            </motion.div>
        );
    }
);
PrismHover.displayName = 'PrismHover';

export default PrismHover;
