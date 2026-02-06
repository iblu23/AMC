import { useState, useEffect, useRef, useCallback, memo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Shield,
    Sparkles,
    HeartPulse,
    Ear,
    Bone,
    ChevronLeft,
    ChevronRight,
    Users,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { usePerformanceMode } from '../hooks/useReducedMotion';

const Services = memo(() => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { isMobile, prefersReducedMotion } = usePerformanceMode();
    const [currentIndex, setCurrentIndex] = useState(0);
    const containerRef = useRef<HTMLDivElement>(null);

    // Drag state
    const [isDragging, setIsDragging] = useState(false);
    const dragStartX = useRef(0);
    const dragStartY = useRef(0);
    const lastDragX = useRef(0);
    const dragVelocity = useRef(0);
    const lastDragTime = useRef(0);
    const animationFrameId = useRef<number | null>(null);
    const rotationOffset = useRef(0);

    const services = [
        {
            icon: <Sparkles className="text-primary" size={32} />,
            key: 'plasticSurgery',
            color: 'plum',
        },
        {
            icon: <Shield className="text-blue-500" size={32} />,
            key: 'generalSurgery',
            color: 'amethyst',
        },
        {
            icon: <HeartPulse className="text-rose-500" size={32} />,
            key: 'aestheticMedicine',
            color: 'lavender',
        },
        {
            icon: <Ear className="text-emerald-500" size={32} />,
            key: 'laryngology',
            color: 'emerald',
        },
        {
            icon: <Bone className="text-amber-500" size={32} />,
            key: 'orthopedics',
            color: 'amber',
        },
        {
            icon: <Users className="text-pink-500" size={32} />,
            key: 'aestheticGynecology',
            color: 'pink',
        },
    ];

    const totalServices = services.length;

    const rotate = useCallback(
        (direction: number) => {
            setCurrentIndex((prev) => {
                const next = prev + direction;
                if (next < 0) return totalServices - 1;
                if (next >= totalServices) return 0;
                return next;
            });
        },
        [totalServices]
    );

    // Smooth rotation with fractional positioning
    const smoothRotate = useCallback(
        (delta: number) => {
            rotationOffset.current += delta;

            // Normalize rotation offset
            while (rotationOffset.current >= 1) {
                rotationOffset.current -= 1;
                setCurrentIndex((prev) => (prev + 1) % totalServices);
            }
            while (rotationOffset.current <= -1) {
                rotationOffset.current += 1;
                setCurrentIndex((prev) => (prev - 1 + totalServices) % totalServices);
            }
        },
        [totalServices]
    );

    // Apply momentum physics - simplified on mobile
    const applyMomentum = useCallback(() => {
        if (Math.abs(dragVelocity.current) < 0.001) {
            dragVelocity.current = 0;
            animationFrameId.current = null;
            return;
        }

        // Apply friction - stronger on mobile for better control
        const friction = isMobile ? 0.85 : 0.92;
        dragVelocity.current *= friction;

        // Apply velocity to rotation
        smoothRotate(dragVelocity.current);

        // Continue animation
        animationFrameId.current = requestAnimationFrame(applyMomentum);
    }, [smoothRotate, isMobile]);

    const handleKeyDown = useCallback(
        (e: KeyboardEvent) => {
            if (e.key === 'ArrowLeft') {
                e.preventDefault();
                rotate(-1);
            } else if (e.key === 'ArrowRight') {
                e.preventDefault();
                rotate(1);
            }
        },
        [rotate]
    );

    const handleWheel = useCallback(
        (e: WheelEvent) => {
            if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
                e.preventDefault();
                if (prefersReducedMotion) {
                    if (e.deltaX > 30) rotate(1);
                    else if (e.deltaX < -30) rotate(-1);
                } else {
                    const delta = -e.deltaX * 0.002;
                    smoothRotate(delta);
                }
            }
        },
        [rotate, smoothRotate, prefersReducedMotion]
    );

    // Mouse drag handlers
    const handleDragStart = useCallback((clientX: number, clientY: number) => {
        setIsDragging(true);
        dragStartX.current = clientX;
        dragStartY.current = clientY;
        lastDragX.current = clientX;
        lastDragTime.current = Date.now();
        dragVelocity.current = 0;

        // Cancel any ongoing momentum
        if (animationFrameId.current) {
            cancelAnimationFrame(animationFrameId.current);
            animationFrameId.current = null;
        }
    }, []);

    const handleDragMove = useCallback(
        (clientX: number, clientY: number) => {
            if (!isDragging) return;

            const deltaX = clientX - lastDragX.current;
            const deltaY = clientY - dragStartY.current;
            const now = Date.now();
            const deltaTime = now - lastDragTime.current;

            // Check if this is more of a vertical scroll
            const totalDeltaX = Math.abs(clientX - dragStartX.current);
            const totalDeltaY = Math.abs(deltaY);

            if (totalDeltaX < 10 && totalDeltaY > 10) {
                // User is scrolling vertically, cancel drag
                return;
            }

            if (deltaTime > 0) {
                // Calculate velocity (pixels per ms, then convert to rotation units)
                const pixelVelocity = deltaX / deltaTime;
                // Sensitivity: how much rotation per pixel
                const sensitivity = 0.003;
                dragVelocity.current = pixelVelocity * sensitivity;

                // Clamp velocity to prevent disorientation
                const maxVelocity = 0.15;
                dragVelocity.current = Math.max(
                    -maxVelocity,
                    Math.min(maxVelocity, dragVelocity.current)
                );
            }

            // Apply rotation based on drag distance
            const rotationDelta = deltaX * 0.003;
            smoothRotate(rotationDelta);

            lastDragX.current = clientX;
            lastDragTime.current = now;
        },
        [isDragging, smoothRotate]
    );

    const handleDragEnd = useCallback(() => {
        if (!isDragging) return;
        setIsDragging(false);

        // Cancel any existing animation before starting new one
        if (animationFrameId.current) {
            cancelAnimationFrame(animationFrameId.current);
            animationFrameId.current = null;
        }

        // Apply momentum if not in reduced motion mode
        if (!prefersReducedMotion && Math.abs(dragVelocity.current) > 0.01) {
            animationFrameId.current = requestAnimationFrame(applyMomentum);
        } else {
            dragVelocity.current = 0;
        }
    }, [isDragging, applyMomentum, prefersReducedMotion]);

    // Mouse event handlers
    const handleMouseDown = useCallback(
        (e: React.MouseEvent) => {
            e.preventDefault();
            handleDragStart(e.clientX, e.clientY);
        },
        [handleDragStart]
    );

    const handleMouseMove = useCallback(
        (e: MouseEvent) => {
            handleDragMove(e.clientX, e.clientY);
        },
        [handleDragMove]
    );

    const handleMouseUp = useCallback(() => {
        handleDragEnd();
    }, [handleDragEnd]);

    // Touch event handlers
    const handleTouchStart = useCallback(
        (e: React.TouchEvent) => {
            if (e.touches.length === 1) {
                const touch = e.touches[0];
                handleDragStart(touch.clientX, touch.clientY);
            }
        },
        [handleDragStart]
    );

    const handleTouchMove = useCallback(
        (e: TouchEvent) => {
            if (e.touches.length === 1) {
                const touch = e.touches[0];
                handleDragMove(touch.clientX, touch.clientY);

                // Prevent default only if we're dragging horizontally
                const deltaX = Math.abs(touch.clientX - dragStartX.current);
                const deltaY = Math.abs(touch.clientY - dragStartY.current);
                if (deltaX > deltaY && deltaX > 10) {
                    e.preventDefault();
                }
            }
        },
        [handleDragMove]
    );

    const handleTouchEnd = useCallback(() => {
        handleDragEnd();
    }, [handleDragEnd]);

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        window.addEventListener('keydown', handleKeyDown);
        container.addEventListener('wheel', handleWheel, { passive: false });

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            container.removeEventListener('wheel', handleWheel);
        };
    }, [handleKeyDown, handleWheel]);

    // Mouse drag listeners
    useEffect(() => {
        if (isDragging) {
            window.addEventListener('mousemove', handleMouseMove);
            window.addEventListener('mouseup', handleMouseUp);

            return () => {
                window.removeEventListener('mousemove', handleMouseMove);
                window.removeEventListener('mouseup', handleMouseUp);
            };
        }
        return undefined;
    }, [isDragging, handleMouseMove, handleMouseUp]);

    // Touch drag listeners
    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        container.addEventListener('touchmove', handleTouchMove, { passive: false });
        container.addEventListener('touchend', handleTouchEnd);
        container.addEventListener('touchcancel', handleTouchEnd);

        return () => {
            container.removeEventListener('touchmove', handleTouchMove);
            container.removeEventListener('touchend', handleTouchEnd);
            container.removeEventListener('touchcancel', handleTouchEnd);
        };
    }, [handleTouchMove, handleTouchEnd]);

    // Cleanup animation frame on unmount
    useEffect(() => {
        return () => {
            if (animationFrameId.current) {
                cancelAnimationFrame(animationFrameId.current);
            }
        };
    }, []);

    const getVisibleIndices = () => {
        const indices = [];
        for (let i = -2; i <= 2; i++) {
            let index = currentIndex + i;
            if (index < 0) index = totalServices + index;
            if (index >= totalServices) index = index - totalServices;
            indices.push(index);
        }
        return indices;
    };

    const getCardStyle = (position: number) => {
        const isCenter = position === 0;
        const isAdjacent = Math.abs(position) === 1;

        // Simplified transforms on mobile for better performance
        if (isMobile) {
            return {
                scale: isCenter ? 1.05 : isAdjacent ? 0.9 : 0.75,
                opacity: isCenter ? 1 : isAdjacent ? 0.6 : 0.3,
                rotateY: 0, // Disable 3D rotation on mobile
                x: position * 45 + '%',
                zIndex: isCenter ? 30 : isAdjacent ? 20 : 10,
                filter: isCenter ? 'brightness(1)' : 'brightness(0.8)',
            };
        }

        return {
            scale: isCenter ? 1.08 : isAdjacent ? 0.85 : 0.72,
            opacity: isCenter ? 1 : isAdjacent ? 0.75 : 0.4,
            rotateY: position * 18,
            x: position * 42 + '%',
            zIndex: isCenter ? 30 : isAdjacent ? 20 : 10,
            filter: isCenter
                ? 'brightness(1) blur(0px)'
                : isAdjacent
                  ? 'brightness(0.88) blur(0px)'
                  : 'brightness(0.65) blur(0.5px)',
        };
    };

    const visibleIndices = getVisibleIndices();

    return (
        <section id="uslugi" data-bp="services" className="py-12 overflow-hidden bg-transparent">
            <motion.div
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                whileHover={{
                    scale: 1.01,
                    y: -2,
                    transition: { duration: 0.3, ease: 'easeOut' },
                }}
                className="group relative max-w-[1200px] mx-auto mb-1.5"
            >
                {/* Layer 1: Glow effect */}
                <div className="absolute -inset-1 rounded-[1.25rem] blur-lg group-hover:blur-xl transition-all duration-300" style={{ background: `linear-gradient(135deg, var(--glow-color-1-hex) 0%, var(--glow-color-2-hex) 100%)`, opacity: 'var(--glow-opacity, 0.35)' }} />

                {/* Layer 2: Gradient border */}
                <div className="absolute -inset-[1px] bg-gradient-to-r from-primary via-accent to-warm dark:from-accent dark:via-primary dark:to-warm rounded-[1.25rem] opacity-30 group-hover:opacity-60 group-hover:shadow-2xl transition-all duration-300" />

                {/* Layer 3: Main panel */}
                <div className="relative overflow-hidden rounded-[1.25rem] bg-gradient-medical shadow-xl border border-primary/10 group-hover:shadow-2xl transition-all duration-300">
                    <div className="relative z-10 flex flex-col items-center justify-center p-3 md:p-4">
                        {/* Layer 4: Interior Glass Panel */}
                        <div className="w-full rounded-[1rem] border border-white/40 dark:border-white/10 bg-white/40 dark:bg-slate-900/40 p-4 sm:p-5 backdrop-blur-xl shadow-xl group-hover:bg-white/50 dark:group-hover:bg-slate-900/50 transition-all duration-300 overflow-hidden">
                            <div className="relative z-10 space-y-3">
                                {/* Top decorative line */}
                                <motion.div
                                    className="h-[2px] w-20 mx-auto"
                                    style={{
                                        background:
                                            'linear-gradient(90deg, transparent 0%, var(--line-color-1-hex) 30%, var(--line-color-2-hex) 70%, transparent 100%)',
                                    }}
                                    initial={{ width: 0, opacity: 0 }}
                                    whileInView={{ width: 80, opacity: 1 }}
                                    viewport={{ once: true }}
                                    transition={{ duration: 0.8, delay: 0.2 }}
                                />

                                <h2 className="font-sans text-xs font-normal text-primary uppercase tracking-[0.3em] text-center group-hover:scale-105 transition-transform duration-300">
                                    {t('services.section.tag')}
                                </h2>
                                <h3 className="font-script text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight text-center group-hover:scale-[1.02] transition-transform duration-300 leading-tight">
                                    <span className="text-gradient drop-shadow-sm group-hover:drop-shadow-md transition-all duration-300">
                                        {t('services.section.title')}{' '}
                                        {t('services.section.titleHighlight')}
                                    </span>
                                </h3>

                                {/* Buttons */}
                                <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                                    <Link
                                        to="/price-list"
                                        className="btn-premium inline-flex items-center justify-center gap-2 px-5 py-2 bg-primary/80 text-white rounded-full font-medium uppercase tracking-widest text-xs border border-primary/20 transition-all hover:bg-primary hover:text-white hover:border-primary hover:shadow-lg hover:shadow-primary/30 hover:scale-105"
                                    >
                                        {t('services.section.priceListButton')}
                                    </Link>
                                    <Link
                                        to="/gallery"
                                        className="btn-premium inline-flex items-center justify-center gap-2 px-5 py-2 bg-primary/80 text-white rounded-full font-medium uppercase tracking-widest text-xs border border-primary/20 transition-all hover:bg-primary hover:text-white hover:border-primary hover:shadow-lg hover:shadow-primary/30 hover:scale-105"
                                    >
                                        {t('services.section.galleryButton')}
                                    </Link>
                                    <Link
                                        to="/zabiegi"
                                        className="btn-premium inline-flex items-center justify-center gap-2 px-5 py-2 bg-primary/80 text-white rounded-full font-medium uppercase tracking-widest text-xs border border-primary/20 transition-all hover:bg-primary hover:text-white hover:border-primary hover:shadow-lg hover:shadow-primary/30 hover:scale-105"
                                    >
                                        {t('services.section.allButton')}
                                    </Link>
                                </div>

                                {/* Bottom decorative line */}
                                <motion.div
                                    className="h-[2px] w-20 mx-auto"
                                    style={{
                                        background:
                                            'linear-gradient(90deg, transparent 0%, var(--line-color-2-hex) 30%, var(--line-color-1-hex) 70%, transparent 100%)',
                                    }}
                                    initial={{ width: 0, opacity: 0 }}
                                    whileInView={{ width: 80, opacity: 1 }}
                                    viewport={{ once: true }}
                                    transition={{ duration: 0.8, delay: 0.3 }}
                                />
                            </div>

                            {/* Shimmer effect inside panel */}
                            <motion.div
                                className="absolute inset-0 pointer-events-none"
                                style={{
                                    background:
                                        'linear-gradient(105deg, transparent 40%, rgba(255,255,255,0.15) 50%, transparent 60%)',
                                }}
                                initial={{ x: '-100%' }}
                                whileInView={{ x: '200%' }}
                                viewport={{ once: true }}
                                transition={{ duration: 1.5, delay: 0.5, ease: 'easeInOut' }}
                            />
                        </div>
                    </div>
                </div>
            </motion.div>
            <div className="max-w-[1600px] mx-auto px-4 sm:px-12 lg:px-20 md:px-12 xl:px-16">
                {/* Carousel Container */}
                <div
                    ref={containerRef}
                    className="relative h-[390px] overflow-visible px-4 md:px-12 lg:px-16"
                    role="region"
                    aria-label={t('services.carousel.label')}
                    aria-live="polite"
                    aria-atomic="false"
                    onMouseDown={handleMouseDown}
                    onTouchStart={handleTouchStart}
                    style={{
                        perspective: '3000px',
                        cursor: isDragging ? 'grabbing' : 'grab',
                        userSelect: 'none',
                        WebkitUserSelect: 'none',
                        MozUserSelect: 'none',
                        msUserSelect: 'none',
                    }}
                >
                    {/* Screen reader instructions */}
                    <div className="sr-only" role="status" aria-live="polite">
                        {t('services.carousel.instructions')}
                    </div>
                    {/* Navigation Arrows */}
                    <button
                        onClick={() => rotate(-1)}
                        className="absolute -left-2 md:left-0 top-1/2 -translate-y-1/2 z-40 p-4 rounded-full text-primary hover:bg-primary hover:text-white transition-all duration-300 hover:scale-110"
                        aria-label={t('services.carousel.previous')}
                        aria-controls="services-carousel"
                        type="button"
                    >
                        <ChevronLeft size={24} aria-hidden="true" />
                    </button>
                    <button
                        onClick={() => rotate(1)}
                        className="absolute -right-2 md:right-0 top-1/2 -translate-y-1/2 z-40 p-4 rounded-full text-primary hover:bg-primary hover:text-white transition-all duration-300 hover:scale-110"
                        aria-label={t('services.carousel.next')}
                        aria-controls="services-carousel"
                        type="button"
                    >
                        <ChevronRight size={24} aria-hidden="true" />
                    </button>

                    {/* Cards */}
                    <div
                        id="services-carousel"
                        className="absolute inset-x-0 top-8 bottom-8 flex items-center justify-center"
                    >
                        <AnimatePresence mode="popLayout">
                            {visibleIndices.map((serviceIndex, idx) => {
                                const service = services[serviceIndex];
                                const position = idx - 2;
                                const isCenter = position === 0;

                                return (
                                    <motion.div
                                        key={`${serviceIndex}-${currentIndex}`}
                                        animate={getCardStyle(position)}
                                        exit={{ opacity: 0, scale: 0.8 }}
                                        transition={{
                                            duration: 0.55,
                                            ease: [0.25, 0.46, 0.45, 0.94],
                                        }}
                                        className="absolute w-full max-w-sm"
                                        style={{
                                            transformStyle: 'preserve-3d',
                                        }}
                                    >
                                        <motion.div
                                            whileHover={
                                                isCenter && !isMobile ? { scale: 1.02 } : {}
                                            }
                                            role="button"
                                            tabIndex={isCenter ? 0 : -1}
                                            aria-label={t(
                                                `proceduresDetailed.categories.${service.key}.title`
                                            )}
                                            className={`group relative bg-white dark:bg-[#201526] border-primary/10 p-8 rounded-[2.5rem] cursor-pointer ring-2 ring-primary/5 transition-all duration-500 ${
                                                isCenter
                                                    ? 'hover:ring-primary/30 shadow-2xl shadow-primary/10'
                                                    : Math.abs(position) === 1
                                                      ? 'pointer-events-none shadow-lg shadow-black/5'
                                                      : 'pointer-events-none shadow-md shadow-black/5'
                                            }`}
                                            onClick={() =>
                                                isCenter && navigate(`/zabiegi#${service.key}`)
                                            }
                                            onKeyDown={(e) => {
                                                if (
                                                    isCenter &&
                                                    (e.key === 'Enter' || e.key === ' ')
                                                ) {
                                                    e.preventDefault();
                                                    navigate(`/zabiegi#${service.key}`);
                                                }
                                            }}
                                        >
                                            <div className="relative w-16 h-16 rounded-2xl bg-slate-100 dark:bg-white/5 flex items-center justify-center mb-8 ring-1 ring-primary/10 group-hover:ring-primary/40 transition-all duration-300">
                                                <div className="absolute inset-0 bg-primary/40 blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded-full" />
                                                <motion.div
                                                    animate={
                                                        isCenter &&
                                                        !isMobile &&
                                                        !prefersReducedMotion
                                                            ? { y: [0, -6, 0] }
                                                            : {}
                                                    }
                                                    whileHover={
                                                        isCenter && !isMobile
                                                            ? { rotate: 15, scale: 1.1 }
                                                            : {}
                                                    }
                                                    transition={{
                                                        y: {
                                                            duration: 3.5,
                                                            repeat: Infinity,
                                                            ease: 'easeInOut',
                                                        },
                                                        rotate: {
                                                            type: 'spring',
                                                            stiffness: 300,
                                                            damping: 10,
                                                        },
                                                    }}
                                                    className="relative z-10 flex items-center justify-center text-primary group-hover:text-white transition-colors duration-500"
                                                >
                                                    {service.icon}
                                                </motion.div>
                                            </div>
                                            <div>
                                                <h4 className="text-2xl font-medium text-foreground dark:text-white mb-4 subpixel-antialiased">
                                                    {t(
                                                        `proceduresDetailed.categories.${service.key}.title`
                                                    )}
                                                </h4>
                                                <p className="text-slate-700 dark:text-slate-300 leading-relaxed mb-8">
                                                    {t(
                                                        `proceduresDetailed.categories.${service.key}.description`
                                                    )}
                                                </p>
                                            </div>
                                            <Link
                                                to={`/zabiegi#${service.key}`}
                                                className="relative flex items-center gap-2 text-primary font-medium group-hover:gap-4 transition-all duration-300"
                                                tabIndex={isCenter ? 0 : -1}
                                            >
                                                {t('services.learnMore')} <span>→</span>
                                            </Link>
                                            <div className="absolute inset-0 rounded-[2.5rem] bg-gradient-to-br from-primary/5 via-transparent to-primary/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
                                        </motion.div>
                                    </motion.div>
                                );
                            })}
                        </AnimatePresence>
                    </div>
                </div>
            </div>
        </section>
    );
});

Services.displayName = 'Services';

export default Services;
