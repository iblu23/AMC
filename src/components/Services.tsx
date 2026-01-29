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

const Services = memo(() => {
    const { t } = useTranslation();
    const navigate = useNavigate();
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
    const prefersReducedMotion = useRef(
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
    const isMobile = useRef(window.innerWidth < 768);

    const services = [
        {
            icon: <Sparkles className="text-purple-500" size={32} />,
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
        const friction = isMobile.current ? 0.85 : 0.92;
        dragVelocity.current *= friction;

        // Apply velocity to rotation
        smoothRotate(dragVelocity.current);

        // Continue animation
        animationFrameId.current = requestAnimationFrame(applyMomentum);
    }, [smoothRotate]);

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
                if (prefersReducedMotion.current) {
                    if (e.deltaX > 30) rotate(1);
                    else if (e.deltaX < -30) rotate(-1);
                } else {
                    const delta = -e.deltaX * 0.002;
                    smoothRotate(delta);
                }
            }
        },
        [rotate, smoothRotate]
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
        if (!prefersReducedMotion.current && Math.abs(dragVelocity.current) > 0.01) {
            animationFrameId.current = requestAnimationFrame(applyMomentum);
        } else {
            dragVelocity.current = 0;
        }
    }, [isDragging, applyMomentum]);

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
        if (isMobile.current) {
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
        <section
            id="uslugi"
            className="py-0 bg-slate-50 dark:bg-slate-900/50 rounded-[3rem] overflow-hidden mb-6"
        >
            <motion.div
                whileHover={{
                    scale: 1.02,
                    zIndex: 10,
                }}
                className="group relative max-w-[1600px] mx-auto px-4 sm:px-12 lg:px-20 md:px-12 xl:px-16 pt-4 pb-3 px-3 rounded-3xl bg-white dark:bg-[#201526]/50 border border-primary/10 cursor-pointer ring-2 ring-primary/5 transition-all duration-300 mb-1.5"
            >
                <div className="flex flex-col md:flex-row md:items-end justify-between mb-1 gap-4">
                    <div className="max-w-2xl">
                        <h2 className="text-sm font-normal text-primary uppercase tracking-widest mb-2 group-hover:text-primary-dark transition-colors duration-300">
                            {t('services.section.tag')}
                        </h2>
                        <h3 className="text-4xl md:text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-primary via-[#9b7fb2] to-accent dark:from-[#e2d5ec] dark:via-[#b395ca] dark:to-accent leading-tight group-hover:text-primary transition-colors duration-300">
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-[#9b7fb2] to-accent dark:from-[#e2d5ec] dark:via-[#b395ca] dark:to-accent">
                                {t('services.section.title')}
                            </span>{' '}
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-[#9b7fb2] to-accent dark:from-[#e2d5ec] dark:via-[#b395ca] dark:to-accent">
                                {t('services.section.titleHighlight')}
                            </span>
                        </h3>
                    </div>
                    <div className="flex flex-col gap-3">
                        <Link
                            to="/price-list"
                            className="btn-premium inline-flex items-center gap-3 px-8 py-2 bg-primary/80 text-white rounded-full font-medium uppercase tracking-widest text-sm border border-primary/20 transition-all hover:bg-primary hover:text-white hover:border-primary hover:shadow-lg hover:shadow-primary/30 hover:scale-110"
                        >
                            {t('services.section.priceListButton')}
                        </Link>
                        <Link
                            to="/gallery"
                            className="btn-premium inline-flex items-center gap-3 px-8 py-2 bg-primary/80 text-white rounded-full font-medium uppercase tracking-widest text-sm border border-primary/20 transition-all hover:bg-primary hover:text-white hover:border-primary hover:shadow-lg hover:shadow-primary/30 hover:scale-110"
                        >
                            {t('services.section.galleryButton')}
                        </Link>
                        <Link
                            to="/zabiegi"
                            className="btn-premium inline-flex items-center gap-3 px-8 py-2 bg-primary/80 text-white rounded-full font-medium uppercase tracking-widest text-sm border border-primary/20 transition-all hover:bg-primary hover:text-white hover:border-primary hover:shadow-lg hover:shadow-primary/30 hover:scale-110"
                        >
                            {t('services.section.allButton')}
                        </Link>
                    </div>
                </div>
                <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-primary/5 via-transparent to-primary/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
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
                                                isCenter && !isMobile.current ? { scale: 1.02 } : {}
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
                                                        !isMobile.current &&
                                                        !prefersReducedMotion.current
                                                            ? { y: [0, -6, 0] }
                                                            : {}
                                                    }
                                                    whileHover={
                                                        isCenter && !isMobile.current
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
