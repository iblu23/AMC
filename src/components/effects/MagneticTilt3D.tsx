import { useRef, useState, useCallback, memo, useMemo, useEffect } from 'react';
import { motion, useSpring, useInView, useReducedMotion } from 'framer-motion';
import { LUXE, type PhotoEffectProps } from './shared';
import { useIsMobile } from '../../hooks/useReducedMotion';
import { gpuLayer } from '../../utils/hardwareAcceleration';
import { buildOptimizedImageUrl, buildOptimizedSrcSet } from '../../utils/responsiveImageUrl';

export const MagneticTilt3D = memo(
    ({
        src,
        alt,
        className = '',
        onClick,
        index = 0,
        priority = false,
        sizes,
        width,
        height,
    }: PhotoEffectProps) => {
        const ref = useRef<HTMLDivElement>(null);
        const prefersReduced = useReducedMotion();
        const isMobile = useIsMobile();
        const [glowPos, setGlowPos] = useState({ x: 50, y: 50 });
        const [isHovered, setIsHovered] = useState(false);
        const [isLoaded, setIsLoaded] = useState(false);
        const [hasError, setHasError] = useState(false);
        const [forceOriginal, setForceOriginal] = useState(false);
        const isInView = useInView(ref, { once: true, margin: '-60px' });
        const shouldLoad = priority || isInView;

        useEffect(() => {
            setIsLoaded(false);
            setHasError(false);
            setForceOriginal(false);
        }, [src]);

        const responsiveSizes = sizes || '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw';
        const sourceForOptimization = useMemo(() => src.replace(/[?&]v=[^&]+/, ''), [src]);

        const avifSrcSet = useMemo(
            () =>
                shouldLoad && !forceOriginal
                    ? buildOptimizedSrcSet(sourceForOptimization, [360, 640, 960, 1280], 'avif', 58)
                    : '',
            [forceOriginal, shouldLoad, sourceForOptimization]
        );
        const webpSrcSet = useMemo(
            () =>
                shouldLoad && !forceOriginal
                    ? buildOptimizedSrcSet(sourceForOptimization, [360, 640, 960, 1280], 'webp', 72)
                    : '',
            [forceOriginal, shouldLoad, sourceForOptimization]
        );
        const jpegFallback = useMemo(
            () =>
                shouldLoad && !forceOriginal
                    ? buildOptimizedImageUrl(sourceForOptimization, 960, 'jpeg', 84)
                    : sourceForOptimization,
            [forceOriginal, shouldLoad, sourceForOptimization]
        );
        const backdropUrl = useMemo(
            () =>
                shouldLoad && !forceOriginal
                    ? buildOptimizedImageUrl(sourceForOptimization, 1280, 'webp', 52)
                    : sourceForOptimization,
            [forceOriginal, shouldLoad, sourceForOptimization]
        );
        const imagePadding = useMemo(() => {
            if (!width || !height) {
                return '0.75rem';
            }

            return width / height < 0.85 ? '0.75rem 0.65rem 0.9rem' : '0.65rem';
        }, [height, width]);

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
                    <div
                        aria-hidden="true"
                        className="absolute inset-0 opacity-75"
                        style={{
                            backgroundImage: `url("${backdropUrl}")`,
                            backgroundPosition: 'center center',
                            backgroundRepeat: 'no-repeat',
                            backgroundSize: 'cover',
                            filter: 'blur(22px)',
                            transform: 'scale(1.08)',
                        }}
                    />

                    {/* The image */}
                    <picture className="relative z-10 block h-full w-full">
                        {!forceOriginal && avifSrcSet && (
                            <source srcSet={avifSrcSet} sizes={responsiveSizes} type="image/avif" />
                        )}
                        {!forceOriginal && webpSrcSet && (
                            <source srcSet={webpSrcSet} sizes={responsiveSizes} type="image/webp" />
                        )}
                        <img
                            src={
                                shouldLoad
                                    ? jpegFallback
                                    : 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=='
                            }
                            alt={alt}
                            className={`w-full h-full object-contain object-center transition-transform duration-700 ease-out ${isMobile ? 'group-hover:scale-[1.02]' : 'group-hover:scale-[1.04]'} ${isLoaded ? 'opacity-100' : 'opacity-0'}`}
                            style={{
                                ...gpuLayer,
                                objectPosition: 'center center',
                                padding: imagePadding,
                            }}
                            loading={priority ? 'eager' : 'lazy'}
                            decoding="async"
                            fetchPriority={priority ? 'high' : 'auto'}
                            sizes={responsiveSizes}
                            onLoad={() => setIsLoaded(true)}
                            onError={() => {
                                if (!forceOriginal) {
                                    setForceOriginal(true);
                                    return;
                                }
                                setHasError(true);
                            }}
                        />
                    </picture>

                    {!isLoaded && !hasError && (
                        <div className="absolute inset-0 animate-pulse bg-gradient-to-br from-white/30 via-white/15 to-white/25" />
                    )}

                    {hasError && (
                        <div className="absolute inset-0 flex items-center justify-center bg-white/20 backdrop-blur-sm">
                            <div className="h-10 w-10 rounded-full border border-primary/25" />
                        </div>
                    )}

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
