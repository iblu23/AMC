/**
 * Gallery Modal - Desktop Implementation
 *
 * Premium glassmorphism modal for desktop viewports.
 * Uses extracted core hooks for navigation state.
 *
 * ⚠️ DESKTOP SOURCE OF TRUTH
 * This file preserves the original desktop appearance pixel-perfectly.
 * DO NOT modify unless explicitly for desktop enhancements.
 */

import { useRef, useMemo, useCallback, memo } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import SmartImage from '@/components/images/SmartImage';
import { SharedElement } from '../motion/SharedElement';
import { useGalleryState } from './core/useGalleryState';
import { usePortalMount } from './core/usePortalMount';
import { useMobileGestures } from './core/useMobileGestures';
import { useDeviceCapabilities } from './core/useDeviceCapabilities';
import { useImagePreload } from './core/useImagePreload';
import { GalleryModalBaseProps } from './core/types';
import styles from './styles/mobile.module.css';

// ── PaginationDot ────────────────────────────────────────────────────────────
// memo'd so only the 2 dots whose isActive changes re-render on each navigation.
// onActivate is the stable useCallback from the parent; dotIndex is a primitive.
interface PaginationDotProps {
    dotIndex: number;
    isActive: boolean;
    onActivate: (index: number) => void;
    label: string;
}
const PaginationDot = memo(({ dotIndex, isActive, onActivate, label }: PaginationDotProps) => {
    const handleClick = useCallback(() => onActivate(dotIndex), [onActivate, dotIndex]);
    return (
        <button
            type="button"
            onClick={handleClick}
            aria-label={label}
            className="relative h-2.5 rounded-full transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#cea378]/45"
            style={{
                width: isActive ? '2.5rem' : '0.65rem',
                background: isActive
                    ? 'linear-gradient(90deg, rgba(206,163,120,0.94) 0%, rgba(255,255,255,0.94) 100%)'
                    : 'rgba(134,104,119,0.28)',
                boxShadow: isActive ? '0 8px 18px rgba(206,163,120,0.24)' : 'none',
            }}
        />
    );
});
PaginationDot.displayName = 'PaginationDot';
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Performance-optimized gallery modal component.
 * Uses React.memo to prevent unnecessary rerenders.
 */
const DesktopGalleryModalComponent = ({
    images,
    imageAlts,
    initialIndex,
    isOpen,
    sharedLayoutPrefix,
    onClose,
}: GalleryModalBaseProps) => {
    const { t } = useTranslation();
    const prefersReducedMotion = useReducedMotion();
    const closeButtonRef = useRef<HTMLButtonElement>(null);

    // Device capability detection (feature-based, not user-agent)
    const { isMobile } = useDeviceCapabilities();

    // Use extracted state management hook
    const { currentIndex, direction, showNext, showPrev, goToIndex, handleDragEnd } = useGalleryState({
        totalImages: images.length,
        initialIndex,
        isOpen,
        enableKeyboardNav: true, // Enable Arrow Left/Right + ESC (desktop + mobile)
        swipeThreshold: 50,
        onClose, // Enable ESC key to close modal
    });

    // Mobile-only gesture support (swipe down to close, tap-to-toggle, horizontal navigation)
    // NEW: Uses stable container positioning - transforms apply to image layer only (no distortion)
    const {
        controlsVisible,
        swipeProgress,
        isSwiping,
        gestureHandlers,
        imageTransform,
        imageTransition,
        imageNodeRef,
    } = useMobileGestures({
        onClose,
        onSwipeLeft: showNext,
        onSwipeRight: showPrev,
        enableSwipeToClose: isMobile,
        enableSwipeNavigation: isMobile,
        enableTapToToggle: isMobile,
        enablePinchZoom: false, // Future enhancement
        swipeDownThreshold: 120,
        swipeHorizontalThreshold: 60,
        momentumThreshold: 0.4,
    });

    // Use extracted portal mount utilities
    const modalRef = usePortalMount({
        isOpen,
        onClose,
        initialFocusRef: closeButtonRef as React.RefObject<HTMLElement>,
    });

    // Memoize expensive image array transformation (System 10: Performance)
    const imageArray = useMemo(() => {
        if (Array.isArray(images[0])) {
            return images as unknown as string[];
        }
        return images.map((img) => (typeof img === 'string' ? img : img.url));
    }, [images]);

    // Preload adjacent images for smoother navigation (System 10: Performance)
    // Desktop: ±2 images | Mobile: ±1 image (bandwidth optimization)
    useImagePreload({
        images: imageArray,
        currentIndex,
        isOpen,
        desktopRange: 2, // Desktop has more bandwidth
        mobileRange: 1, // Mobile conserves bandwidth
    });

    // Memoize derived values (System 10: Reduce unnecessary computation)
    const canNavigate = useMemo(() => images.length > 1, [images.length]);
    const currentImage = useMemo(() => imageArray[currentIndex], [imageArray, currentIndex]);
    const currentAlt = useMemo(
        () =>
            imageAlts?.[currentIndex] ||
            t('gallery.imageAlt', {
                index: currentIndex + 1,
                defaultValue: `Gallery image ${currentIndex + 1}`,
            }),
        [imageAlts, currentIndex, t]
    );
    const counterLabel = useMemo(
        () =>
            t('gallery.counterLabel', {
                defaultValue: 'Image',
            }),
        [t]
    );

    /** Pagination: adjacent uses step handlers; jumps use one transition + shortest-arc direction (see useGalleryState.goToIndex). */
    const handlePaginationClick = useCallback(
        (index: number) => {
            if (index === currentIndex) return;
            const len = images.length;
            if (index === (currentIndex + 1) % len) {
                showNext();
                return;
            }
            if (index === (currentIndex - 1 + len) % len) {
                showPrev();
                return;
            }
            goToIndex(index);
        },
        [currentIndex, showNext, showPrev, goToIndex, images.length]
    );

    // SSR safety
    if (!isOpen || typeof document === 'undefined') return null;

    return createPortal(
        <AnimatePresence>
            <motion.div
                ref={modalRef}
                initial={{ opacity: 0 }}
                animate={{
                    opacity: 1,
                    // STABLE: Container NEVER moves - no y transform here
                    // Swipe progress only affects image layer via CSS transforms
                }}
                exit={{ opacity: 0 }}
                // Mobile: Apply gesture handlers to overlay for swipe-down-to-close detection
                // Desktop: No gesture handlers (uses framer-motion drag)
                {...(isMobile ? gestureHandlers : {})}
                className={`amc-modal-overlay fixed inset-0 z-[10000] overflow-y-auto overscroll-contain px-3 py-4 sm:px-5 sm:py-6 lg:px-8 lg:py-10 ${styles.galleryOverlay}`}
                style={{
                    background:
                        'radial-gradient(circle at top, rgba(255,255,255,0.58) 0%, rgba(244,237,230,0.42) 24%, rgba(228,221,226,0.28) 48%, rgba(46,25,43,0.68) 100%)',
                    backdropFilter: 'blur(32px) saturate(1.15)',
                    WebkitBackdropFilter: 'blur(32px) saturate(1.15)',
                    WebkitOverflowScrolling: 'touch',
                    isolation: 'isolate',
                    // Swipe progress for top-edge ::after indicator (mobile.module.css)
                    ['--swipe-progress' as string]: swipeProgress,
                }}
                data-swiping={isMobile && isSwiping ? 'true' : 'false'}
                role="dialog"
                aria-label={t('a11y.galleryViewer')}
                onClick={onClose}
            >
                <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                        background:
                            'linear-gradient(180deg, rgba(255,255,255,0.16) 0%, rgba(245,237,228,0.06) 18%, rgba(46,25,43,0.24) 100%)',
                    }}
                />

                {/* Stable layer: avoid remounting full blur stack on every slide (System 10) */}
                <motion.div
                    className="absolute inset-0 pointer-events-none"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 0.48 }}
                    transition={{ duration: prefersReducedMotion ? 0.2 : 0.9 }}
                    style={{
                        background:
                            'radial-gradient(ellipse at 50% 48%, rgba(206,163,120,0.20) 0%, rgba(245,237,228,0.18) 22%, rgba(234,228,236,0.10) 42%, transparent 72%)',
                    }}
                />

                <motion.div
                    className="pointer-events-none absolute left-1/2 top-1/2 h-[55vh] w-[55vh] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 0.28 }}
                    transition={{ duration: prefersReducedMotion ? 0.2 : 1.1 }}
                    style={{
                        background:
                            'radial-gradient(circle, rgba(255,255,255,0.34) 0%, rgba(228,221,226,0.20) 32%, rgba(206,163,120,0.08) 55%, transparent 74%)',
                        transform: 'translate3d(-50%, -50%, 0)',
                        willChange: 'opacity',
                    }}
                />

                <div className="photo-fx-sparkles absolute inset-0 pointer-events-none opacity-20" style={{ transform: 'translateZ(0)' }} />

                <div className="relative z-10 flex min-h-full items-start justify-center sm:items-center">
                    <motion.div
                        initial={
                            prefersReducedMotion
                                ? { opacity: 0.98 }
                                : { opacity: 0, y: 28, scale: 0.97 }
                        }
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={
                            prefersReducedMotion
                                ? { opacity: 0 }
                                : { opacity: 0, y: 18, scale: 0.985 }
                        }
                        transition={{
                            duration: prefersReducedMotion ? 0.18 : 0.45,
                            ease: [0.22, 1, 0.36, 1],
                        }}
                        className={`relative w-full max-w-[1480px] ${styles.modalContainer}`}
                        style={{
                            willChange: 'transform, opacity',
                            WebkitBackfaceVisibility: 'hidden',
                            backfaceVisibility: 'hidden',
                            contain: 'layout style',
                        }}
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div
                            className="pointer-events-none absolute -inset-6 rounded-[2.75rem] blur-3xl"
                            style={{
                                background:
                                    'radial-gradient(circle at 25% 18%, rgba(255,255,255,0.42) 0%, rgba(245,237,228,0.30) 24%, transparent 58%), radial-gradient(circle at 80% 80%, rgba(206,163,120,0.18) 0%, rgba(234,228,236,0.12) 28%, transparent 62%)',
                                opacity: 0.95,
                                transform: 'translateZ(0)',
                                contain: 'strict',
                            }}
                        />

                        <div
                            className="absolute inset-0 rounded-[2.5rem] p-px"
                            style={{
                                background:
                                    'linear-gradient(135deg, rgba(255,255,255,0.74) 0%, rgba(255,255,255,0.26) 22%, rgba(228,221,226,0.46) 54%, rgba(206,163,120,0.44) 100%)',
                                boxShadow:
                                    '0 18px 48px rgba(46,25,43,0.16), 0 0 0 1px rgba(255,255,255,0.08)',
                            }}
                        >
                            <div
                                className={`relative overflow-hidden rounded-[2.5rem] border border-white/25 ${styles.glassPanel}`}
                                style={{
                                    background:
                                        'linear-gradient(145deg, rgba(255,255,255,0.34) 0%, rgba(245,237,228,0.24) 28%, rgba(228,221,226,0.20) 58%, rgba(255,255,255,0.16) 100%)',
                                    backdropFilter: 'blur(28px) saturate(1.15)',
                                    WebkitBackdropFilter: 'blur(28px) saturate(1.15)',
                                    boxShadow:
                                        'inset 0 1px 0 rgba(255,255,255,0.72), inset 0 -1px 0 rgba(255,255,255,0.12), 0 30px 80px rgba(46,25,43,0.18)',
                                    WebkitBackfaceVisibility: 'hidden',
                                    backfaceVisibility: 'hidden',
                                    transform: 'translateZ(0)',
                                }}
                            >
                                <div
                                    className="pointer-events-none absolute inset-0"
                                    style={{
                                        background:
                                            'radial-gradient(ellipse at 18% 8%, rgba(255,255,255,0.44) 0%, transparent 34%), radial-gradient(ellipse at 80% 92%, rgba(206,163,120,0.10) 0%, transparent 40%)',
                                    }}
                                />
                                <div
                                    className="pointer-events-none absolute inset-x-0 top-0 h-px"
                                    style={{
                                        background:
                                            'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.76) 18%, rgba(206,163,120,0.45) 50%, rgba(255,255,255,0.76) 82%, transparent 100%)',
                                    }}
                                />

                                <button
                                    ref={closeButtonRef}
                                    onClick={onClose}
                                    className={`absolute right-4 top-4 z-30 inline-flex h-12 w-12 items-center justify-center rounded-full text-[#2e192b] transition-all duration-300 hover:scale-[1.03] hover:text-[#1f111d] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#cea378]/45 sm:right-5 sm:top-5 ${
                                        styles.closeButton
                                    } ${
                                        // Mobile tap-to-toggle: hide when controls hidden
                                        isMobile && !controlsVisible ? styles.controlHidden : ''
                                    }`}
                                    style={{
                                        background:
                                            'linear-gradient(145deg, rgba(255,255,255,0.62) 0%, rgba(245,237,228,0.42) 100%)',
                                        border: '1px solid rgba(206,163,120,0.24)',
                                        boxShadow:
                                            '0 14px 30px rgba(46,25,43,0.12), inset 0 1px 0 rgba(255,255,255,0.72)',
                                    }}
                                    aria-label={t('a11y.closeGallery')}
                                >
                                    <X size={22} />
                                </button>

                                <div
                                    className={`relative flex flex-col px-3 pb-3 pt-16 sm:px-5 sm:pb-5 sm:pt-18 lg:px-7 lg:pb-6 ${styles.contentWrapper}`}
                                    style={{ minHeight: 'min(84dvh, 860px)' }}
                                >
                                    <div
                                        className="relative flex-1 overflow-hidden rounded-[2rem] p-[1px]"
                                        style={{
                                            background:
                                                'linear-gradient(135deg, rgba(255,255,255,0.55) 0%, rgba(255,255,255,0.16) 34%, rgba(206,163,120,0.28) 100%)',
                                        }}
                                        // Gesture handlers moved to overlay level for unified detection
                                        // This ensures consistent gesture recognition across the entire modal
                                    >
                                        <div
                                            className={`relative flex h-full items-center justify-center overflow-hidden rounded-[calc(2rem-1px)] px-3 py-4 sm:px-6 sm:py-6 lg:px-12 lg:py-10 ${styles.imageContainer}`}
                                            style={{
                                                background:
                                                    'linear-gradient(180deg, rgba(255,255,255,0.24) 0%, rgba(245,237,228,0.18) 22%, rgba(46,25,43,0.10) 100%)',
                                                minHeight: 'min(56dvh, 560px)',
                                            }}
                                        >
                                            <AnimatePresence mode="sync" initial={false}>
                                                <motion.div
                                                    key={`bg-${currentIndex}`}
                                                    aria-hidden="true"
                                                    className="absolute inset-0 scale-[1.06]"
                                                    initial={{ opacity: 0 }}
                                                    animate={{ opacity: 0.5 }}
                                                    exit={{ opacity: 0 }}
                                                    transition={{ duration: prefersReducedMotion ? 0 : 0.32, ease: 'easeInOut' }}
                                                    style={{
                                                        backgroundImage: `url("${currentImage}")`,
                                                        backgroundPosition: 'center center',
                                                        backgroundRepeat: 'no-repeat',
                                                        backgroundSize: 'cover',
                                                        filter: 'blur(34px) saturate(1.05)',
                                                        transform: 'scale(1.06) translateZ(0)',
                                                        contain: 'strict',
                                                    }}
                                                />
                                            </AnimatePresence>
                                            <div
                                                className="pointer-events-none absolute inset-0"
                                                style={{
                                                    background:
                                                        'radial-gradient(circle at center, rgba(255,255,255,0.04) 0%, rgba(245,237,228,0.08) 40%, rgba(46,25,43,0.28) 100%)',
                                                }}
                                            />

                                            {canNavigate && (
                                                <>
                                                    <button
                                                        type="button"
                                                        onClick={(event) => {
                                                            event.stopPropagation();
                                                            showPrev();
                                                        }}
                                                        className={`absolute left-3 top-1/2 z-20 inline-flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full text-[#2e192b] transition-all duration-300 hover:scale-[1.04] hover:-translate-y-1/2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#cea378]/45 sm:left-5 sm:h-14 sm:w-14 ${
                                                            styles.navButton
                                                        } ${
                                                            // Mobile tap-to-toggle: hide when controls hidden
                                                            isMobile && !controlsVisible
                                                                ? styles.controlHidden
                                                                : ''
                                                        }`}
                                                        style={{
                                                            background:
                                                                'linear-gradient(145deg, rgba(255,255,255,0.72) 0%, rgba(245,237,228,0.50) 100%)',
                                                            border: '1px solid rgba(206,163,120,0.28)',
                                                            boxShadow:
                                                                '0 16px 36px rgba(46,25,43,0.14), inset 0 1px 0 rgba(255,255,255,0.78)',
                                                        }}
                                                        aria-label={t('a11y.previousImage', {
                                                            defaultValue: 'Previous image',
                                                        })}
                                                    >
                                                        <ChevronLeft size={26} />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={(event) => {
                                                            event.stopPropagation();
                                                            showNext();
                                                        }}
                                                        className={`absolute right-3 top-1/2 z-20 inline-flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full text-[#2e192b] transition-all duration-300 hover:scale-[1.04] hover:-translate-y-1/2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#cea378]/45 sm:right-5 sm:h-14 sm:w-14 ${
                                                            styles.navButton
                                                        } ${
                                                            // Mobile tap-to-toggle: hide when controls hidden
                                                            isMobile && !controlsVisible
                                                                ? styles.controlHidden
                                                                : ''
                                                        }`}
                                                        style={{
                                                            background:
                                                                'linear-gradient(145deg, rgba(255,255,255,0.72) 0%, rgba(245,237,228,0.50) 100%)',
                                                            border: '1px solid rgba(206,163,120,0.28)',
                                                            boxShadow:
                                                                '0 16px 36px rgba(46,25,43,0.14), inset 0 1px 0 rgba(255,255,255,0.78)',
                                                        }}
                                                        aria-label={t('a11y.nextImage', {
                                                            defaultValue: 'Next image',
                                                        })}
                                                    >
                                                        <ChevronRight size={26} />
                                                    </button>
                                                </>
                                            )}

                                            {/* Stable-height anchor: position:relative + min-height locks geometry.
                                                 All motion children are position:absolute so they never contribute
                                                 to flow — the wrapper height never reflows on enter/exit. */}
                                            <div
                                                className="relative z-10 mx-auto w-full max-w-[1180px]"
                                                style={{ minHeight: 'min(56dvh, 560px)' }}
                                            >
                                                <AnimatePresence custom={direction} mode="sync">
                                                    <motion.div
                                                        key={currentIndex}
                                                        custom={direction}
                                                        initial={
                                                            prefersReducedMotion
                                                                ? { opacity: 0 }
                                                                : {
                                                                      opacity: 0,
                                                                      x: direction > 0 ? 12 : -12,
                                                                      scale: 0.986,
                                                                  }
                                                        }
                                                        animate={{
                                                            opacity: 1,
                                                            x: 0,
                                                            scale: 1,
                                                        }}
                                                        exit={
                                                            prefersReducedMotion
                                                                ? { opacity: 0 }
                                                                : {
                                                                      opacity: 0,
                                                                      x: direction > 0 ? -12 : 12,
                                                                      scale: 0.992,
                                                                  }
                                                        }
                                                        transition={{
                                                            duration: prefersReducedMotion ? 0.12 : 0.26,
                                                            ease: [0.16, 1, 0.3, 1],
                                                        }}
                                                        // MOBILE: Disable framer-motion drag, use custom gesture system
                                                        // This prevents double gesture handling and rubber-band distortion
                                                        ref={isMobile ? (node: HTMLElement | null) => { (imageNodeRef as React.MutableRefObject<HTMLElement | null>).current = node; } : undefined}
                                                        drag={canNavigate && !isMobile ? 'x' : false}
                                                        dragConstraints={{ left: 0, right: 0 }}
                                                        // Reduced elastic on desktop, none on mobile
                                                        dragElastic={isMobile ? 0 : 0.08}
                                                        onDragEnd={
                                                            canNavigate && !isMobile ? handleDragEnd : undefined
                                                        }
                                                        className="absolute inset-0 flex items-center justify-center select-none cursor-grab active:cursor-grabbing"
                                                        style={{
                                                            WebkitBackfaceVisibility: 'hidden',
                                                            backfaceVisibility: 'hidden',
                                                            touchAction: canNavigate
                                                                ? 'none'
                                                                : 'auto',
                                                            // MOBILE: Apply stable transform from gesture system
                                                            // Container stays fixed, only image layer moves
                                                            transform: isMobile ? imageTransform : 'translateZ(0)',
                                                            transition: isMobile ? imageTransition : undefined,
                                                            willChange: isSwiping ? 'transform' : undefined,
                                                        }}
                                                    >
                                                        <div
                                                            className="photo-fx-conic-border absolute -inset-[2px] rounded-[1.7rem] pointer-events-none z-10"
                                                            style={{ opacity: 0.48 }}
                                                        />
                                                        <div
                                                            className="pointer-events-none absolute -inset-5 rounded-[2rem] blur-2xl"
                                                            style={{
                                                                background:
                                                                    'radial-gradient(circle, rgba(255,255,255,0.32) 0%, rgba(206,163,120,0.12) 36%, transparent 72%)',
                                                            }}
                                                        />

                                                        {/* SharedElement only on the initial image (the one opened from the grid).
                                                             During in-modal navigation we use a plain SmartImage — binding a new
                                                             layoutId on every currentIndex change would animate FROM the matching
                                                             grid thumbnail (different LayoutGroup) causing the grid cell to
                                                             visually snap/jump outside the modal. */}
                                                        {sharedLayoutPrefix && currentIndex === initialIndex ? (
                                                            <SharedElement
                                                                layoutId={`${sharedLayoutPrefix}-${currentIndex}`}
                                                                className="block"
                                                            >
                                                                <SmartImage
                                                                    src={currentImage}
                                                                    fallbackSrc="/images/procedures/general.webp"
                                                                    alt={currentAlt}
                                                                    className={`relative z-20 mx-auto w-auto max-w-full rounded-[1.6rem] object-contain shadow-[0_36px_80px_rgba(46,25,43,0.24)] ${styles.galleryImage}`}
                                                                    style={{
                                                                        border: '1px solid rgba(255,255,255,0.48)',
                                                                        maxHeight: 'min(66dvh, 660px)',
                                                                    }}
                                                                    width={1200}
                                                                    height={900}
                                                                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 90vw, (max-width: 1480px) 80vw, 1180px"
                                                                    priority
                                                                    decoding="async"
                                                                />
                                                            </SharedElement>
                                                        ) : (
                                                            <SmartImage
                                                                src={currentImage}
                                                                fallbackSrc="/images/procedures/general.webp"
                                                                alt={currentAlt}
                                                                className={`relative z-20 mx-auto w-auto max-w-full rounded-[1.6rem] object-contain shadow-[0_36px_80px_rgba(46,25,43,0.24)] ${styles.galleryImage}`}
                                                                style={{
                                                                    border: '1px solid rgba(255,255,255,0.48)',
                                                                    maxHeight: 'min(66dvh, 660px)',
                                                                }}
                                                                width={1200}
                                                                height={900}
                                                                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 90vw, (max-width: 1480px) 80vw, 1180px"
                                                                priority
                                                                decoding="async"
                                                            />
                                                        )}

                                                        <div
                                                            className="pointer-events-none absolute inset-0 rounded-[1.7rem]"
                                                            style={{
                                                                background:
                                                                    'linear-gradient(180deg, rgba(255,255,255,0.14) 0%, transparent 18%, transparent 78%, rgba(46,25,43,0.14) 100%)',
                                                            }}
                                                        />

                                                        <motion.div
                                                            key={`shimmer-${currentIndex}`}
                                                            className="pointer-events-none absolute inset-0 overflow-hidden rounded-[1.7rem]"
                                                            initial={{ opacity: 1 }}
                                                            animate={{ opacity: 0 }}
                                                            transition={{
                                                                duration: prefersReducedMotion ? 0.14 : 0.75,
                                                                ease: [0.16, 1, 0.3, 1],
                                                            }}
                                                        >
                                                            <div
                                                                className="absolute inset-0"
                                                                style={{
                                                                    background:
                                                                        'linear-gradient(105deg, transparent 28%, rgba(255,255,255,0.08) 38%, rgba(255,255,255,0.34) 46%, rgba(206,163,120,0.18) 50%, rgba(255,255,255,0.28) 54%, rgba(255,255,255,0.08) 62%, transparent 72%)',
                                                                    animation: prefersReducedMotion
                                                                        ? undefined
                                                                        : 'photoFxDiamondSweep 1.1s ease-out forwards',
                                                                }}
                                                            />
                                                        </motion.div>
                                                    </motion.div>
                                                </AnimatePresence>
                                            </div>
                                        </div>
                                    </div>

                                    <div
                                        className={`mt-4 flex flex-col gap-3 px-1 sm:mt-5 sm:flex-row sm:items-center sm:justify-between sm:px-2 ${styles.footer}`}
                                    >
                                        <div
                                            className={`inline-flex items-center gap-3 self-start rounded-full px-4 py-2 text-[#2e192b] ${styles.counter}`}
                                            style={{
                                                background:
                                                    'linear-gradient(145deg, rgba(255,255,255,0.54) 0%, rgba(245,237,228,0.38) 100%)',
                                                border: '1px solid rgba(206,163,120,0.22)',
                                                boxShadow:
                                                    '0 12px 24px rgba(46,25,43,0.08), inset 0 1px 0 rgba(255,255,255,0.66)',
                                            }}
                                        >
                                            <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#866877]">
                                                {counterLabel}
                                            </span>
                                            <span className="h-4 w-px bg-[rgba(206,163,120,0.32)]" />
                                            <span className="text-sm font-semibold tracking-[0.14em]">
                                                {currentIndex + 1} / {images.length}
                                            </span>
                                        </div>

                                        {canNavigate && (
                                            <div
                                                className={`flex max-w-full items-center gap-2 overflow-x-auto rounded-full px-3 py-2 ${styles.pagination}`}
                                                style={{
                                                    background:
                                                        'linear-gradient(145deg, rgba(255,255,255,0.48) 0%, rgba(245,237,228,0.34) 100%)',
                                                    border: '1px solid rgba(206,163,120,0.18)',
                                                    boxShadow:
                                                        '0 12px 24px rgba(46,25,43,0.08), inset 0 1px 0 rgba(255,255,255,0.6)',
                                                }}
                                            >
                                                {imageArray.map((_, dotIdx) => (
                                                    <PaginationDot
                                                        key={dotIdx}
                                                        dotIndex={dotIdx}
                                                        isActive={dotIdx === currentIndex}
                                                        onActivate={handlePaginationClick}
                                                        label={t('gallery.goToImage', {
                                                            index: dotIdx + 1,
                                                            defaultValue: `Go to image ${dotIdx + 1}`,
                                                        })}
                                                    />
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                </div>
            </motion.div>
        </AnimatePresence>,
        document.body
    );
};

/**
 * Memoized gallery modal export.
 *
 * Prevents unnecessary rerenders when parent components update.
 * Component only rerenders when props actually change (shallow comparison).
 *
 * Performance optimizations applied:
 * - React.memo wrapper (component-level memoization)
 * - useMemo for derived values (imageArray, navigation state, i18n lookups)
 * - Adjacent + jump pagination: goToIndex uses shortest arc on the circle (no stepped timeouts)
 * - Ambient glow/halo: stable subtree (no per-slide remount)
 * - AnimatePresence mode="sync": enter/exit overlap for snappier perceived swap
 * - SmartImage: priority for sharp swap; criticalVisual omitted in overlay to avoid repeated LCP preload work
 */
export const DesktopGalleryModal = memo(DesktopGalleryModalComponent);
