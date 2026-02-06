import { useRef, useState, useCallback, useEffect, memo } from 'react';
import { motion, useScroll, useTransform, useSpring, useInView, useReducedMotion } from 'framer-motion';

// ═══════════════════════════════════════════════════════════════
// LUXURY FEMININE & MEDICAL EXCLUSIVITY — Photo Effects Library
// Warm taupe (#B29B89), rose-gold, champagne, soft teal accents
// ═══════════════════════════════════════════════════════════════

// Theme-driven color tokens via CSS custom properties
const LUXE = {
    get primary() { return getComputedStyle(document.documentElement).getPropertyValue('--primary-hex').trim() || '#B29B89'; },
    get light() { return getComputedStyle(document.documentElement).getPropertyValue('--accent-hex').trim() || '#c4ad9d'; },
    get dark() { return getComputedStyle(document.documentElement).getPropertyValue('--warm-hex').trim() || '#a08a78'; },
    get deepDark() { return getComputedStyle(document.documentElement).getPropertyValue('--muted-foreground-hex').trim() || '#8a7568'; },
    get champagne() { return getComputedStyle(document.documentElement).getPropertyValue('--accent-hex').trim() || '#d5c8bc'; },
    get roseGold() { return getComputedStyle(document.documentElement).getPropertyValue('--accent-hex').trim() || '#c9a89a'; },
    get blush() { return getComputedStyle(document.documentElement).getPropertyValue('--accent-hex').trim() || '#e8d5cc'; },
    get teal() { return getComputedStyle(document.documentElement).getPropertyValue('--secondary-hex').trim() || '#7fb2a8'; },
    get cream() { return getComputedStyle(document.documentElement).getPropertyValue('--primary-hex').trim() || '#faf8f6'; },
    get gold() { return getComputedStyle(document.documentElement).getPropertyValue('--warm-hex').trim() || '#c8a882'; },
};

interface PhotoEffectProps {
    src: string;
    alt: string;
    className?: string;
    onClick?: () => void;
    index?: number;
    aspectRatio?: string;
    children?: React.ReactNode;
}

// ─────────────────────────────────────────────────────────────
// 1) MAGNETIC TILT 3D — follows cursor with rose-gold glow aura
// ─────────────────────────────────────────────────────────────
export const MagneticTilt3D = memo(({
    src,
    alt,
    className = '',
    onClick,
    index = 0,
}: PhotoEffectProps) => {
    const ref = useRef<HTMLDivElement>(null);
    const prefersReduced = useReducedMotion();
    const [glowPos, setGlowPos] = useState({ x: 50, y: 50 });
    const [isHovered, setIsHovered] = useState(false);
    const isInView = useInView(ref, { once: true, margin: '-60px' });

    const springConfig = { stiffness: 150, damping: 15, mass: 0.5 };
    const rotateX = useSpring(0, springConfig);
    const rotateY = useSpring(0, springConfig);

    const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
        if (prefersReduced || !ref.current) return;
        const rect = ref.current.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width;
        const y = (e.clientY - rect.top) / rect.height;
        const tiltX = (y - 0.5) * -20;
        const tiltY = (x - 0.5) * 20;
        rotateX.set(tiltX);
        rotateY.set(tiltY);
        setGlowPos({ x: x * 100, y: y * 100 });
    }, [prefersReduced, rotateX, rotateY]);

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
                perspective: 800,
                transformStyle: 'preserve-3d',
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
                    rotateX,
                    rotateY,
                    transformStyle: 'preserve-3d',
                }}
            >
                {/* The image */}
                <img
                    src={src}
                    alt={alt}
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.12]"
                    loading="lazy"
                    decoding="async"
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
});
MagneticTilt3D.displayName = 'MagneticTilt3D';


// ─────────────────────────────────────────────────────────────
// 2) SILK REVEAL — scroll-triggered silk curtain mask from center
// ─────────────────────────────────────────────────────────────
export const SilkReveal = memo(({
    src,
    alt,
    className = '',
    onClick,
    index = 0,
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
            <img
                src={src}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover scale-110 blur-xl opacity-40"
                loading="lazy"
            />

            {/* Silk curtain reveal — clip-path circle expanding */}
            <motion.div
                className="relative w-full h-full overflow-hidden"
                style={{
                    clipPath: useTransform(smoothClip, (v) => `circle(${v}% at 50% 50%)`),
                }}
            >
                <img
                    src={src}
                    alt={alt}
                    className="w-full h-full object-cover transition-transform duration-1000 ease-out group-hover:scale-110"
                    loading="lazy"
                    decoding="async"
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
});
SilkReveal.displayName = 'SilkReveal';


// ─────────────────────────────────────────────────────────────
// 3) ORCHID BLOOM — organic scale bloom with petal-like soft glow
// ─────────────────────────────────────────────────────────────
export const OrchidBloom = memo(({
    src,
    alt,
    className = '',
    onClick,
    index = 0,
}: PhotoEffectProps) => {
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
                <img
                    src={src}
                    alt={alt}
                    className="w-full h-full object-cover transition-all duration-700 ease-out group-hover:scale-[1.08] group-hover:brightness-105"
                    loading="lazy"
                    decoding="async"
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
});
OrchidBloom.displayName = 'OrchidBloom';


// ─────────────────────────────────────────────────────────────
// 4) LIQUID MORPH — fluid organic border-radius morphing
// ─────────────────────────────────────────────────────────────
export const LiquidMorph = memo(({
    src,
    alt,
    className = '',
    onClick,
    index = 0,
}: PhotoEffectProps) => {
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
                <img
                    src={src}
                    alt={alt}
                    className="w-full h-full object-cover transition-all duration-700 ease-out group-hover:scale-110 group-hover:saturate-[1.1]"
                    loading="lazy"
                    decoding="async"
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
});
LiquidMorph.displayName = 'LiquidMorph';


// ─────────────────────────────────────────────────────────────
// 5) PARALLAX DEPTH — multi-layer parallax with floating elements
// ─────────────────────────────────────────────────────────────
export const ParallaxDepth = memo(({
    src,
    alt,
    className = '',
    onClick,
    index = 0,
}: PhotoEffectProps) => {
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
                <img
                    src={src}
                    alt={alt}
                    className="w-full h-full object-cover"
                    loading="lazy"
                    decoding="async"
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
});
ParallaxDepth.displayName = 'ParallaxDepth';


// ─────────────────────────────────────────────────────────────
// 6) PRISM HOVER — prismatic color refraction shifting on hover
// ─────────────────────────────────────────────────────────────
export const PrismHover = memo(({
    src,
    alt,
    className = '',
    onClick,
    index = 0,
}: PhotoEffectProps) => {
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
            <img
                src={src}
                alt={alt}
                className="w-full h-full object-cover transition-all duration-700 ease-out group-hover:scale-[1.12]"
                loading="lazy"
                decoding="async"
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
});
PrismHover.displayName = 'PrismHover';


// ─────────────────────────────────────────────────────────────
// 7) VELVET FRAME — deep warm velvet frame with gold filigree
// ─────────────────────────────────────────────────────────────
export const VelvetFrame = memo(({
    src,
    alt,
    className = '',
    onClick,
    index = 0,
}: PhotoEffectProps) => {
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
                    <img
                        src={src}
                        alt={alt}
                        className="w-full h-full object-cover transition-all duration-700 ease-out group-hover:scale-110 group-hover:brightness-[1.05]"
                        loading="lazy"
                        decoding="async"
                    />

                    {/* Gold corner filigree accents */}
                    <div className="absolute top-2 left-2 w-8 h-8 pointer-events-none opacity-0 group-hover:opacity-70 transition-all duration-500 delay-100"
                        style={{
                            borderTop: `2px solid ${LUXE.gold}`,
                            borderLeft: `2px solid ${LUXE.gold}`,
                            borderRadius: '4px 0 0 0',
                        }}
                    />
                    <div className="absolute top-2 right-2 w-8 h-8 pointer-events-none opacity-0 group-hover:opacity-70 transition-all duration-500 delay-150"
                        style={{
                            borderTop: `2px solid ${LUXE.gold}`,
                            borderRight: `2px solid ${LUXE.gold}`,
                            borderRadius: '0 4px 0 0',
                        }}
                    />
                    <div className="absolute bottom-2 left-2 w-8 h-8 pointer-events-none opacity-0 group-hover:opacity-70 transition-all duration-500 delay-200"
                        style={{
                            borderBottom: `2px solid ${LUXE.gold}`,
                            borderLeft: `2px solid ${LUXE.gold}`,
                            borderRadius: '0 0 0 4px',
                        }}
                    />
                    <div className="absolute bottom-2 right-2 w-8 h-8 pointer-events-none opacity-0 group-hover:opacity-70 transition-all duration-500 delay-250"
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
});
VelvetFrame.displayName = 'VelvetFrame';


// ─────────────────────────────────────────────────────────────
// 8) GLASS ELEVATION — frosted glass card with depth layers
// ─────────────────────────────────────────────────────────────
export const GlassElevation = memo(({
    src,
    alt,
    className = '',
    onClick,
    index = 0,
}: PhotoEffectProps) => {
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
                    transform: isHovered ? 'translate(8px, 8px) rotate(2deg)' : 'translate(4px, 4px)',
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
                <img
                    src={src}
                    alt={alt}
                    className="w-full h-full object-cover transition-all duration-700 ease-out group-hover:scale-[1.08]"
                    loading="lazy"
                    decoding="async"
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
});
GlassElevation.displayName = 'GlassElevation';


// ─────────────────────────────────────────────────────────────
// GALLERY EFFECT DISTRIBUTOR — assigns effects in a luxury pattern
// ─────────────────────────────────────────────────────────────
// @ts-expect-error Reserved for future gallery effect rotation
const _EFFECT_CYCLE = [
    MagneticTilt3D,
    OrchidBloom,
    PrismHover,
    VelvetFrame,
    SilkReveal,
    LiquidMorph,
    ParallaxDepth,
    GlassElevation,
] as const;

export const getPhotoEffect = () => {
    return SilkReveal; // All images use SilkReveal effect (image 5's effect)
};

export default {
    MagneticTilt3D,
    SilkReveal,
    OrchidBloom,
    LiquidMorph,
    ParallaxDepth,
    PrismHover,
    VelvetFrame,
    GlassElevation,
    getPhotoEffect,
};
