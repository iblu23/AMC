import { useRef, memo } from 'react';
import { motion, useScroll, useTransform, useSpring, useInView } from 'framer-motion';
import Image from 'next/image';
import { LUXE, type PhotoEffectProps } from './shared';

export const SilkReveal = memo(
    ({
        src,
        alt,
        className = '',
        onClick,
        index = 0,
        priority = false,
        sizes = '(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw',
        blurDataURL,
    }: PhotoEffectProps) => {
        const ref = useRef<HTMLDivElement>(null);
        const isInView = useInView(ref, { once: true, margin: '-80px' });
        const { scrollYProgress } = useScroll({
            target: ref,
            offset: ['start end', 'center center'],
        });

        const clipProgress = useTransform(scrollYProgress, [0, 1], [0, 100]);
        const smoothClip = useSpring(clipProgress, { stiffness: 60, damping: 20 });

        return (
            <motion.div
                ref={ref}
                className={`photo-fx-silk relative overflow-hidden rounded-3xl cursor-pointer group ${className}`}
                onClick={onClick}
                initial={{ opacity: 0 }}
                animate={isInView ? { opacity: 1 } : {}}
                transition={{ duration: 0.5, delay: index * 0.08 }}
            >
                {/* Blurred teaser behind the curtain */}
                <Image
                    src={src}
                    alt=""
                    aria-hidden="true"
                    fill
                    sizes={sizes}
                    className="absolute inset-0 w-full h-full object-cover scale-110 blur-xl opacity-40"
                    loading="lazy"
                    placeholder={blurDataURL ? 'blur' : 'empty'}
                    blurDataURL={blurDataURL}
                />

                {/* Silk curtain reveal — clip-path circle expanding */}
                <motion.div
                    className="relative w-full h-full overflow-hidden"
                    style={{
                        clipPath: useTransform(smoothClip, (v) => `circle(${v}% at 50% 50%)`),
                    }}
                >
                    <Image
                        src={src}
                        alt={alt}
                        fill
                        sizes={sizes}
                        className="w-full h-full object-cover object-[center_35%] sm:object-center transition-transform duration-1000 ease-out group-hover:scale-110"
                        loading={priority ? 'eager' : 'lazy'}
                        decoding="async"
                        priority={priority}
                        placeholder={blurDataURL ? 'blur' : 'empty'}
                        blurDataURL={blurDataURL}
                    />

                    {/* Prismatic rose-gold overlay on hover */}
                    <div
                        className="absolute inset-0 pointer-events-none opacity-0 group-hover:opacity-100 transition-all duration-700"
                        style={{
                            background: `linear-gradient(135deg, ${LUXE.roseGold}15 0%, transparent 40%, ${LUXE.teal}10 70%, ${LUXE.gold}12 100%)`,
                        }}
                    />
                </motion.div>

                {/* Elegant ring border animation */}
                <motion.div
                    className="absolute inset-0 rounded-3xl pointer-events-none"
                    style={{
                        border: `2px solid ${LUXE.primary}30`,
                        scale: useTransform(smoothClip, [0, 100], [1.2, 1]),
                        opacity: useTransform(smoothClip, [0, 50, 100], [0, 0.8, 1]),
                    }}
                />

                {/* Glowing border effect */}
                <div
                    className="absolute inset-0 rounded-3xl pointer-events-none transition-all duration-500"
                    style={{
                        boxShadow: `
                        inset 0 0 20px ${LUXE.roseGold}40,
                        inset 0 0 40px ${LUXE.primary}20,
                        0 0 20px ${LUXE.roseGold}30,
                        0 0 40px ${LUXE.primary}15
                    `,
                    }}
                />

                {/* Enhanced glow on hover */}
                <div
                    className="absolute inset-0 rounded-3xl pointer-events-none opacity-0 group-hover:opacity-100 transition-all duration-700"
                    style={{
                        boxShadow: `
                        inset 0 0 30px ${LUXE.gold}60,
                        inset 0 0 60px ${LUXE.roseGold}40,
                        0 0 30px ${LUXE.gold}40,
                        0 0 60px ${LUXE.roseGold}20
                    `,
                    }}
                />

                {/* Shimmer sweep */}
                <div className="photo-fx-shimmer-sweep absolute inset-0 pointer-events-none opacity-0 group-hover:opacity-100" />
            </motion.div>
        );
    }
);
SilkReveal.displayName = 'SilkReveal';

export default SilkReveal;
