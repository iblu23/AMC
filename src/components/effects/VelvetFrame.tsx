import { useRef, useState, memo } from 'react';
import { motion, useInView } from 'framer-motion';
import Image from 'next/image';
import { LUXE, type PhotoEffectProps } from './shared';

export const VelvetFrame = memo(
    ({ src, alt, className = '', onClick, index = 0 }: PhotoEffectProps) => {
        const ref = useRef<HTMLDivElement>(null);
        const isInView = useInView(ref, { once: true, margin: '-50px' });
        const [isHovered, setIsHovered] = useState(false);

        return (
            <motion.div
                ref={ref}
                className={`photo-fx-velvet relative overflow-visible cursor-pointer group ${className}`}
                initial={{ opacity: 0, y: 30, rotateX: 15 }}
                animate={isInView ? { opacity: 1, y: 0, rotateX: 0 } : {}}
                transition={{ duration: 0.8, delay: index * 0.06, ease: [0.22, 1, 0.36, 1] }}
                style={{ perspective: 1000 }}
                onMouseEnter={() => setIsHovered(true)}
                onMouseLeave={() => setIsHovered(false)}
                onClick={onClick}
                whileHover={{ y: -6, transition: { duration: 0.3 } }}
            >
                {/* Outer velvet frame */}
                <div
                    className="relative p-[6px] rounded-[1.75rem] transition-all duration-500"
                    style={{
                        background: isHovered
                            ? `linear-gradient(135deg, ${LUXE.gold}60 0%, ${LUXE.roseGold}50 25%, ${LUXE.champagne}70 50%, ${LUXE.roseGold}50 75%, ${LUXE.gold}60 100%)`
                            : `linear-gradient(135deg, ${LUXE.primary}40 0%, ${LUXE.light}30 50%, ${LUXE.primary}40 100%)`,
                    }}
                >
                    {/* Inner image container */}
                    <div className="relative overflow-hidden rounded-[1.5rem]">
                        <Image
                            src={src}
                            alt={alt}
                            className="w-full h-full object-cover transition-all duration-700 ease-out group-hover:scale-110 group-hover:brightness-[1.05]"
                            fill
                            sizes="100vw"
                            unoptimized
                        />

                        {/* Gold corner filigree accents */}
                        <div
                            className="absolute top-2 left-2 w-8 h-8 pointer-events-none opacity-0 group-hover:opacity-70 transition-all duration-500 delay-100"
                            style={{
                                borderTop: `2px solid ${LUXE.gold}`,
                                borderLeft: `2px solid ${LUXE.gold}`,
                                borderRadius: '4px 0 0 0',
                            }}
                        />
                        <div
                            className="absolute top-2 right-2 w-8 h-8 pointer-events-none opacity-0 group-hover:opacity-70 transition-all duration-500 delay-150"
                            style={{
                                borderTop: `2px solid ${LUXE.gold}`,
                                borderRight: `2px solid ${LUXE.gold}`,
                                borderRadius: '0 4px 0 0',
                            }}
                        />
                        <div
                            className="absolute bottom-2 left-2 w-8 h-8 pointer-events-none opacity-0 group-hover:opacity-70 transition-all duration-500 delay-200"
                            style={{
                                borderBottom: `2px solid ${LUXE.gold}`,
                                borderLeft: `2px solid ${LUXE.gold}`,
                                borderRadius: '0 0 0 4px',
                            }}
                        />
                        <div
                            className="absolute bottom-2 right-2 w-8 h-8 pointer-events-none opacity-0 group-hover:opacity-70 transition-all duration-500 delay-250"
                            style={{
                                borderBottom: `2px solid ${LUXE.gold}`,
                                borderRight: `2px solid ${LUXE.gold}`,
                                borderRadius: '0 0 4px 0',
                            }}
                        />

                        {/* Warm cinematic overlay */}
                        <div
                            className="absolute inset-0 pointer-events-none transition-opacity duration-500"
                            style={{
                                background: `radial-gradient(ellipse at center, transparent 50%, ${LUXE.deepDark}50 100%)`,
                                opacity: isHovered ? 0.5 : 0.25,
                            }}
                        />

                        {/* Shimmer */}
                        <div className="photo-fx-shimmer-sweep absolute inset-0 pointer-events-none opacity-0 group-hover:opacity-100" />
                    </div>
                </div>

                {/* Luxury shadow */}
                <div
                    className="absolute inset-0 rounded-[1.75rem] -z-10 transition-all duration-500"
                    style={{
                        boxShadow: isHovered
                            ? `0 25px 50px -15px ${LUXE.primary}50, 0 0 60px -20px ${LUXE.gold}30`
                            : `0 8px 20px -8px ${LUXE.primary}20`,
                        transform: 'translateY(4px)',
                    }}
                />
            </motion.div>
        );
    }
);
VelvetFrame.displayName = 'VelvetFrame';

export default VelvetFrame;
