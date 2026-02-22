import { useRef, useState, useCallback, memo } from 'react';
import { motion, useSpring, useInView, useReducedMotion } from 'framer-motion';
import Image from 'next/image';
import { LUXE, type PhotoEffectProps } from './shared';
import { useIsMobile } from '../../hooks/useReducedMotion';
import { gpuLayer } from '../../utils/hardwareAcceleration';

export const MagneticTilt3D = memo(
    ({ src, alt, className = '', onClick, index = 0 }: PhotoEffectProps) => {
        const ref = useRef<HTMLDivElement>(null);
        const prefersReduced = useReducedMotion();
        const isMobile = useIsMobile();
        const [glowPos, setGlowPos] = useState({ x: 50, y: 50 });
        const [isHovered, setIsHovered] = useState(false);
        const isInView = useInView(ref, { once: true, margin: '-60px' });

        const springConfig = { stiffness: 150, damping: 15, mass: 0.5 };
        const rotateX = useSpring(0, springConfig);
        const rotateY = useSpring(0, springConfig);

        const handleMouseMove = useCallback(
            (e: React.MouseEvent<HTMLDivElement>) => {
                if (prefersReduced || isMobile || !ref.current) return;
                const rect = ref.current.getBoundingClientRect();
                const x = (e.clientX - rect.left) / rect.width;
                const y = (e.clientY - rect.top) / rect.height;
                const tiltX = (y - 0.5) * -20;
                const tiltY = (x - 0.5) * 20;
                rotateX.set(tiltX);
                rotateY.set(tiltY);
                setGlowPos({ x: x * 100, y: y * 100 });
            },
            [prefersReduced, isMobile, rotateX, rotateY]
        );

        const handleMouseLeave = useCallback(() => {
            rotateX.set(0);
            rotateY.set(0);
            setIsHovered(false);
        }, [rotateX, rotateY]);

        return (
            <motion.div
                ref={ref}
                className={`photo-fx-magnetic relative overflow-hidden rounded-2xl cursor-pointer group ${className}`}
                style={{
                    perspective: isMobile ? 'none' : 800,
                    transformStyle: isMobile ? 'flat' : 'preserve-3d',
                    ...gpuLayer,
                }}
                initial={{ opacity: 0, y: 50, scale: 0.85, filter: 'blur(12px)' }}
                animate={isInView ? { opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' } : {}}
                transition={{ duration: 0.7, delay: index * 0.06, ease: [0.22, 1, 0.36, 1] }}
                onMouseMove={handleMouseMove}
                onMouseEnter={() => setIsHovered(true)}
                onMouseLeave={handleMouseLeave}
                onClick={onClick}
            >
                <motion.div
                    className="relative w-full h-full rounded-2xl overflow-hidden"
                    style={{
                        rotateX: isMobile ? 0 : rotateX,
                        rotateY: isMobile ? 0 : rotateY,
                        transformStyle: isMobile ? 'flat' : 'preserve-3d',
                        ...gpuLayer,
                    }}
                >
                    {/* The image */}
                    <Image
                        src={src}
                        alt={alt}
                        className={`w-full h-full object-cover transition-transform duration-700 ease-out ${isMobile ? 'group-hover:scale-105' : 'group-hover:scale-[1.12]'}`}
                        style={gpuLayer}
                        fill
                        sizes="100vw"
                        unoptimized
                    />

                    {/* Cursor-following rose-gold spotlight */}
                    <div
                        className="absolute inset-0 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-500"
                        style={{
                            background: `radial-gradient(circle at ${glowPos.x}% ${glowPos.y}%, ${LUXE.roseGold}40 0%, transparent 55%)`,
                        }}
                    />

                    {/* Diamond shimmer sweep */}
                    <div className="photo-fx-diamond-shimmer absolute inset-0 pointer-events-none opacity-0 group-hover:opacity-100" />

                    {/* Luxury vignette — warm cinematic edges */}
                    <div
                        className="absolute inset-0 pointer-events-none transition-opacity duration-500"
                        style={{
                            background: `radial-gradient(ellipse at center, transparent 45%, ${LUXE.deepDark}35 100%)`,
                            opacity: isHovered ? 0.8 : 0.4,
                        }}
                    />

                    {/* Inner glow frame on hover */}
                    <div
                        className="absolute inset-0 rounded-2xl pointer-events-none opacity-0 group-hover:opacity-100 transition-all duration-500"
                        style={{
                            boxShadow: `inset 0 0 40px ${LUXE.roseGold}30, inset 0 0 80px ${LUXE.primary}15`,
                        }}
                    />

                    {/* Warm bottom gradient for depth */}
                    <div
                        className="absolute bottom-0 left-0 right-0 h-2/5 pointer-events-none transition-opacity duration-500"
                        style={{
                            background: `linear-gradient(to top, ${LUXE.deepDark}60 0%, transparent 100%)`,
                            opacity: isHovered ? 0.6 : 0.3,
                        }}
                    />
                </motion.div>

                {/* External luxury glow shadow */}
                <div
                    className="absolute -inset-1 rounded-2xl -z-10 transition-all duration-500"
                    style={{
                        boxShadow: isHovered
                            ? `0 25px 60px -12px ${LUXE.primary}50, 0 15px 30px -8px ${LUXE.roseGold}30, 0 0 40px ${LUXE.primary}20`
                            : `0 8px 20px -8px ${LUXE.primary}25`,
                    }}
                />

                {/* Animated conic gradient border on hover */}
                <div
                    className="photo-fx-conic-border absolute -inset-[2px] rounded-2xl pointer-events-none z-30 transition-opacity duration-500"
                    style={{ opacity: isHovered ? 1 : 0 }}
                />
            </motion.div>
        );
    }
);
MagneticTilt3D.displayName = 'MagneticTilt3D';

export default MagneticTilt3D;
