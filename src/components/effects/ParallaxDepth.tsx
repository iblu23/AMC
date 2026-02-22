import { useRef, memo } from 'react';
import { motion, useScroll, useTransform, useInView } from 'framer-motion';
import Image from 'next/image';
import { LUXE, type PhotoEffectProps } from './shared';

export const ParallaxDepth = memo(
    ({ src, alt, className = '', onClick, index = 0 }: PhotoEffectProps) => {
        const ref = useRef<HTMLDivElement>(null);
        const isInView = useInView(ref, { once: true, margin: '-50px' });
        const { scrollYProgress } = useScroll({
            target: ref,
            offset: ['start end', 'end start'],
        });

        const y = useTransform(scrollYProgress, [0, 1], [40, -40]);
        const scale = useTransform(scrollYProgress, [0, 0.5, 1], [1.15, 1, 1.05]);
        const overlayOpacity = useTransform(scrollYProgress, [0, 0.5, 1], [0.4, 0.1, 0.3]);

        return (
            <motion.div
                ref={ref}
                className={`photo-fx-parallax relative overflow-hidden rounded-2xl cursor-pointer group ${className}`}
                initial={{ opacity: 0, y: 60 }}
                animate={isInView ? { opacity: 1, y: 0 } : {}}
                transition={{ duration: 0.7, delay: index * 0.05 }}
                onClick={onClick}
                whileHover={{ scale: 1.03, transition: { duration: 0.3 } }}
            >
                {/* Parallax image layer */}
                <motion.div className="relative w-full h-full" style={{ y, scale }}>
                    <Image
                        src={src}
                        alt={alt}
                        className="w-full h-full object-cover"
                        fill
                        sizes="100vw"
                        unoptimized
                    />
                </motion.div>

                {/* Depth gradient overlay — warm cinematic */}
                <motion.div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                        background: `linear-gradient(180deg, ${LUXE.deepDark}40 0%, transparent 30%, transparent 70%, ${LUXE.primary}50 100%)`,
                        opacity: overlayOpacity,
                    }}
                />

                {/* Floating sparkle particles */}
                <div className="photo-fx-sparkles absolute inset-0 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-700" />

                {/* Premium inner glow */}
                <div
                    className="absolute inset-0 rounded-2xl pointer-events-none opacity-0 group-hover:opacity-100 transition-all duration-600"
                    style={{
                        boxShadow: `inset 0 0 60px ${LUXE.roseGold}20, inset 0 0 120px ${LUXE.gold}08`,
                    }}
                />

                {/* Shimmer */}
                <div className="photo-fx-shimmer-sweep absolute inset-0 pointer-events-none opacity-0 group-hover:opacity-100" />

                {/* External depth shadow */}
                <div
                    className="absolute inset-0 rounded-2xl -z-10 opacity-0 group-hover:opacity-100 transition-all duration-500"
                    style={{
                        boxShadow: `0 30px 60px -15px ${LUXE.primary}40, 0 15px 30px -10px ${LUXE.roseGold}25`,
                        transform: 'translateY(6px)',
                    }}
                />
            </motion.div>
        );
    }
);
ParallaxDepth.displayName = 'ParallaxDepth';

export default ParallaxDepth;
