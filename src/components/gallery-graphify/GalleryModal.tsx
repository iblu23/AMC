import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import SmartImage from '@/components/images/SmartImage';
import { useGalleryNavigation } from '@/hooks/useGalleryNavigation';
import { SharedElement } from '@/components/motion/SharedElement';

interface GalleryModalProps {
    images: string[];
    imageAlts?: string[];
    initialIndex: number;
    isOpen: boolean;
    sharedLayoutPrefix?: string;
    onClose: () => void;
}

export const GalleryModal = ({
    images,
    imageAlts,
    initialIndex,
    isOpen,
    sharedLayoutPrefix,
    onClose,
}: GalleryModalProps) => {
    const { t } = useTranslation();
    const prefersReducedMotion = useReducedMotion();
    const modalRef = useRef<HTMLDivElement>(null);
    const previousFocusRef = useRef<Element | null>(null);
    const closeButtonRef = useRef<HTMLButtonElement>(null);

    const { currentIndex, direction, showNext, showPrev, handleDragEnd } = useGalleryNavigation({
        totalImages: images.length,
        initialIndex,
        isOpen,
        enableKeyboardNav: false,
    });

    useEffect(() => {
        if (isOpen) {
            previousFocusRef.current = document.activeElement;
            setTimeout(() => closeButtonRef.current?.focus(), 100);
            document.body.style.overflow = 'hidden';
            modalRef.current?.scrollTo({ top: 0, behavior: 'auto' });
        }

        return () => {
            if (isOpen) {
                document.body.style.overflow = '';
                (previousFocusRef.current as HTMLElement | null)?.focus();
            }
        };
    }, [isOpen]);

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (!isOpen) return;
            if (event.key === 'Escape') onClose();
            if (event.key === 'ArrowLeft') showPrev();
            if (event.key === 'ArrowRight') showNext();

            if (event.key === 'Tab') {
                const focusableElements = modalRef.current?.querySelectorAll(
                    'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
                );
                if (!focusableElements || focusableElements.length === 0) return;

                const firstElement = focusableElements[0];
                const lastElement = focusableElements[focusableElements.length - 1];

                if (event.shiftKey && document.activeElement === firstElement) {
                    event.preventDefault();
                    (lastElement as HTMLElement).focus();
                } else if (!event.shiftKey && document.activeElement === lastElement) {
                    event.preventDefault();
                    (firstElement as HTMLElement).focus();
                }
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, onClose, showNext, showPrev]);

    if (!isOpen || typeof document === 'undefined') return null;

    const canNavigate = images.length > 1;
    const currentImage = images[currentIndex];
    const currentAlt =
        imageAlts?.[currentIndex] ||
        t('gallery.imageAlt', {
            index: currentIndex + 1,
            defaultValue: `Gallery image ${currentIndex + 1}`,
        });
    const counterLabel = t('gallery.counterLabel', {
        defaultValue: 'Image',
    });

    return createPortal(
        <AnimatePresence>
            <motion.div
                ref={modalRef}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="amc-modal-overlay fixed inset-0 z-[10000] overflow-y-auto overscroll-contain px-3 py-4 sm:px-5 sm:py-6 lg:px-8 lg:py-10"
                style={{
                    background:
                        'radial-gradient(circle at top, rgba(255,255,255,0.58) 0%, rgba(244,237,230,0.42) 24%, rgba(228,221,226,0.28) 48%, rgba(46,25,43,0.68) 100%)',
                    backdropFilter: 'blur(32px) saturate(1.15)',
                    WebkitBackdropFilter: 'blur(32px) saturate(1.15)',
                    WebkitOverflowScrolling: 'touch',
                    isolation: 'isolate',
                }}
                role="dialog"
                aria-modal="true"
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

                <motion.div
                    key={`glow-${currentIndex}`}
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
                    key={`halo-${currentIndex}`}
                    className="pointer-events-none absolute left-1/2 top-1/2 h-[55vh] w-[55vh] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
                    initial={{ opacity: 0, scale: 0.92 }}
                    animate={{ opacity: 0.28, scale: 1 }}
                    transition={{ duration: prefersReducedMotion ? 0.2 : 1.1 }}
                    style={{
                        background:
                            'radial-gradient(circle, rgba(255,255,255,0.34) 0%, rgba(228,221,226,0.20) 32%, rgba(206,163,120,0.08) 55%, transparent 74%)',
                    }}
                />

                <div className="photo-fx-sparkles absolute inset-0 pointer-events-none opacity-20" />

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
                        className="relative w-full max-w-[1480px]"
                        style={{
                            willChange: 'transform, opacity',
                            WebkitBackfaceVisibility: 'hidden',
                            backfaceVisibility: 'hidden',
                        }}
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div
                            className="pointer-events-none absolute -inset-6 rounded-[2.75rem] blur-3xl"
                            style={{
                                background:
                                    'radial-gradient(circle at 25% 18%, rgba(255,255,255,0.42) 0%, rgba(245,237,228,0.30) 24%, transparent 58%), radial-gradient(circle at 80% 80%, rgba(206,163,120,0.18) 0%, rgba(234,228,236,0.12) 28%, transparent 62%)',
                                opacity: 0.95,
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
                                className="relative overflow-hidden rounded-[2.5rem] border border-white/25"
                                style={{
                                    background:
                                        'linear-gradient(145deg, rgba(255,255,255,0.34) 0%, rgba(245,237,228,0.24) 28%, rgba(228,221,226,0.20) 58%, rgba(255,255,255,0.16) 100%)',
                                    backdropFilter: 'blur(28px) saturate(1.15)',
                                    WebkitBackdropFilter: 'blur(28px) saturate(1.15)',
                                    boxShadow:
                                        'inset 0 1px 0 rgba(255,255,255,0.72), inset 0 -1px 0 rgba(255,255,255,0.12), 0 30px 80px rgba(46,25,43,0.18)',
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
                                    className="absolute right-4 top-4 z-30 inline-flex h-12 w-12 items-center justify-center rounded-full text-[#2e192b] transition-all duration-300 hover:scale-[1.03] hover:text-[#1f111d] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#cea378]/45 sm:right-5 sm:top-5"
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
                                    className="relative flex flex-col px-3 pb-3 pt-16 sm:px-5 sm:pb-5 sm:pt-18 lg:px-7 lg:pb-6"
                                    style={{ minHeight: 'min(84dvh, 860px)' }}
                                >
                                    <div
                                        className="relative flex-1 overflow-hidden rounded-[2rem] p-[1px]"
                                        style={{
                                            background:
                                                'linear-gradient(135deg, rgba(255,255,255,0.55) 0%, rgba(255,255,255,0.16) 34%, rgba(206,163,120,0.28) 100%)',
                                        }}
                                    >
                                        <div
                                            className="relative flex h-full items-center justify-center overflow-hidden rounded-[calc(2rem-1px)] px-3 py-4 sm:px-6 sm:py-6 lg:px-12 lg:py-10"
                                            style={{
                                                background:
                                                    'linear-gradient(180deg, rgba(255,255,255,0.24) 0%, rgba(245,237,228,0.18) 22%, rgba(46,25,43,0.10) 100%)',
                                                minHeight: 'min(56dvh, 560px)',
                                            }}
                                        >
                                            <div
                                                aria-hidden="true"
                                                className="absolute inset-0 scale-[1.06] opacity-50"
                                                style={{
                                                    backgroundImage: `url("${currentImage}")`,
                                                    backgroundPosition: 'center center',
                                                    backgroundRepeat: 'no-repeat',
                                                    backgroundSize: 'cover',
                                                    filter: 'blur(34px) saturate(1.05)',
                                                }}
                                            />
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
                                                        className="absolute left-3 top-1/2 z-20 inline-flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full text-[#2e192b] transition-all duration-300 hover:scale-[1.04] hover:-translate-y-1/2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#cea378]/45 sm:left-5 sm:h-14 sm:w-14"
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
                                                        className="absolute right-3 top-1/2 z-20 inline-flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full text-[#2e192b] transition-all duration-300 hover:scale-[1.04] hover:-translate-y-1/2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#cea378]/45 sm:right-5 sm:h-14 sm:w-14"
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

                                            <div className="relative z-10 mx-auto w-full max-w-[1180px]">
                                                <AnimatePresence custom={direction} mode="wait">
                                                    <motion.div
                                                        key={currentIndex}
                                                        custom={direction}
                                                        initial={
                                                            prefersReducedMotion
                                                                ? { opacity: 0 }
                                                                : {
                                                                      opacity: 0,
                                                                      x: direction > 0 ? 80 : -80,
                                                                      scale: 0.975,
                                                                      filter: 'blur(5px)',
                                                                  }
                                                        }
                                                        animate={{
                                                            opacity: 1,
                                                            x: 0,
                                                            scale: 1,
                                                            filter: 'blur(0px)',
                                                        }}
                                                        exit={
                                                            prefersReducedMotion
                                                                ? { opacity: 0 }
                                                                : {
                                                                      opacity: 0,
                                                                      x: direction > 0 ? -80 : 80,
                                                                      scale: 0.985,
                                                                      filter: 'blur(5px)',
                                                                  }
                                                        }
                                                        transition={{
                                                            duration: prefersReducedMotion
                                                                ? 0.16
                                                                : 0.42,
                                                            ease: [0.22, 1, 0.36, 1],
                                                        }}
                                                        drag={canNavigate ? 'x' : false}
                                                        dragConstraints={{ left: 0, right: 0 }}
                                                        dragElastic={0.12}
                                                        onDragEnd={
                                                            canNavigate ? handleDragEnd : undefined
                                                        }
                                                        className="relative select-none cursor-grab active:cursor-grabbing"
                                                        style={{
                                                            WebkitBackfaceVisibility: 'hidden',
                                                            backfaceVisibility: 'hidden',
                                                            touchAction: canNavigate
                                                                ? 'none'
                                                                : 'auto',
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

                                                        {sharedLayoutPrefix ? (
                                                            <SharedElement
                                                                layoutId={`${sharedLayoutPrefix}-${currentIndex}`}
                                                                className="block"
                                                            >
                                                                <SmartImage
                                                                    src={currentImage}
                                                                    fallbackSrc="/images/procedures/general.webp"
                                                                    alt={currentAlt}
                                                                    className="relative z-20 mx-auto w-auto max-w-full rounded-[1.6rem] object-contain shadow-[0_36px_80px_rgba(46,25,43,0.24)]"
                                                                    style={{
                                                                        border: '1px solid rgba(255,255,255,0.48)',
                                                                        maxHeight:
                                                                            'min(66dvh, 660px)',
                                                                    }}
                                                                    width={1200}
                                                                    height={900}
                                                                    sizes="(max-width: 768px) 100vw, 1200px"
                                                                    priority
                                                                    criticalVisual
                                                                />
                                                            </SharedElement>
                                                        ) : (
                                                            <SmartImage
                                                                src={currentImage}
                                                                fallbackSrc="/images/procedures/general.webp"
                                                                alt={currentAlt}
                                                                className="relative z-20 mx-auto w-auto max-w-full rounded-[1.6rem] object-contain shadow-[0_36px_80px_rgba(46,25,43,0.24)]"
                                                                style={{
                                                                    border: '1px solid rgba(255,255,255,0.48)',
                                                                    maxHeight: 'min(66dvh, 660px)',
                                                                }}
                                                                width={1200}
                                                                height={900}
                                                                sizes="(max-width: 768px) 100vw, 1200px"
                                                                priority
                                                                criticalVisual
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
                                                            initial={{ opacity: 0.8 }}
                                                            animate={{ opacity: 0 }}
                                                            transition={{
                                                                duration: prefersReducedMotion
                                                                    ? 0.18
                                                                    : 1.1,
                                                                delay: 0.15,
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

                                    <div className="mt-4 flex flex-col gap-3 px-1 sm:mt-5 sm:flex-row sm:items-center sm:justify-between sm:px-2">
                                        <div
                                            className="inline-flex items-center gap-3 self-start rounded-full px-4 py-2 text-[#2e192b]"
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
                                                className="flex max-w-full items-center gap-2 overflow-x-auto rounded-full px-3 py-2"
                                                style={{
                                                    background:
                                                        'linear-gradient(145deg, rgba(255,255,255,0.48) 0%, rgba(245,237,228,0.34) 100%)',
                                                    border: '1px solid rgba(206,163,120,0.18)',
                                                    boxShadow:
                                                        '0 12px 24px rgba(46,25,43,0.08), inset 0 1px 0 rgba(255,255,255,0.6)',
                                                }}
                                            >
                                                {images.map((_, index) => (
                                                    <button
                                                        key={index}
                                                        type="button"
                                                        onClick={() => {
                                                            if (index === currentIndex) return;
                                                            if (
                                                                index ===
                                                                (currentIndex + 1) % images.length
                                                            ) {
                                                                showNext();
                                                                return;
                                                            }
                                                            if (
                                                                index ===
                                                                (currentIndex - 1 + images.length) %
                                                                    images.length
                                                            ) {
                                                                showPrev();
                                                                return;
                                                            }
                                                            const delta = index - currentIndex;
                                                            if (
                                                                Math.abs(delta) <=
                                                                images.length / 2
                                                            ) {
                                                                if (delta > 0) {
                                                                    for (
                                                                        let step = 0;
                                                                        step < delta;
                                                                        step += 1
                                                                    ) {
                                                                        setTimeout(
                                                                            showNext,
                                                                            step * 18
                                                                        );
                                                                    }
                                                                } else {
                                                                    for (
                                                                        let step = 0;
                                                                        step < Math.abs(delta);
                                                                        step += 1
                                                                    ) {
                                                                        setTimeout(
                                                                            showPrev,
                                                                            step * 18
                                                                        );
                                                                    }
                                                                }
                                                            } else if (delta > 0) {
                                                                for (
                                                                    let step = 0;
                                                                    step < images.length - delta;
                                                                    step += 1
                                                                ) {
                                                                    setTimeout(showPrev, step * 18);
                                                                }
                                                            } else {
                                                                for (
                                                                    let step = 0;
                                                                    step <
                                                                    images.length - Math.abs(delta);
                                                                    step += 1
                                                                ) {
                                                                    setTimeout(showNext, step * 18);
                                                                }
                                                            }
                                                        }}
                                                        aria-label={t('gallery.goToImage', {
                                                            index: index + 1,
                                                            defaultValue: `Go to image ${index + 1}`,
                                                        })}
                                                        className="relative h-2.5 rounded-full transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#cea378]/45"
                                                        style={{
                                                            width:
                                                                index === currentIndex
                                                                    ? '2.5rem'
                                                                    : '0.65rem',
                                                            background:
                                                                index === currentIndex
                                                                    ? 'linear-gradient(90deg, rgba(206,163,120,0.94) 0%, rgba(255,255,255,0.94) 100%)'
                                                                    : 'rgba(134,104,119,0.28)',
                                                            boxShadow:
                                                                index === currentIndex
                                                                    ? '0 8px 18px rgba(206,163,120,0.24)'
                                                                    : 'none',
                                                        }}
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
