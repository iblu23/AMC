import { useEffect, useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Image from 'next/image';
import { useGalleryNavigation } from '../hooks/useGalleryNavigation';
import { SharedElement } from './motion/SharedElement';

interface GalleryModalProps {
    images: string[];
    initialIndex: number;
    isOpen: boolean;
    sharedLayoutPrefix?: string;
    onClose: () => void;
}

export const GalleryModal = ({
    images,
    initialIndex,
    isOpen,
    sharedLayoutPrefix,
    onClose,
}: GalleryModalProps) => {
    const { t } = useTranslation();
    const [mounted, setMounted] = useState(false);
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
        setMounted(true);
        if (isOpen) {
            previousFocusRef.current = document.activeElement;
            setTimeout(() => closeButtonRef.current?.focus(), 100);
            document.body.style.overflow = 'hidden';
        }

        return () => {
            if (isOpen) {
                document.body.style.overflow = '';
                (previousFocusRef.current as HTMLElement)?.focus();
            }
        };
    }, [isOpen]);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (!isOpen) return;
            if (e.key === 'Escape') onClose();
            if (e.key === 'ArrowLeft') showPrev();
            if (e.key === 'ArrowRight') showNext();

            // Focus trap
            if (e.key === 'Tab') {
                const focusableElements = modalRef.current?.querySelectorAll(
                    'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
                );
                if (!focusableElements || focusableElements.length === 0) return;

                const firstElement = focusableElements[0];
                const lastElement = focusableElements[focusableElements.length - 1];

                if (e.shiftKey && document.activeElement === firstElement) {
                    e.preventDefault();
                    (lastElement as HTMLElement).focus();
                } else if (!e.shiftKey && document.activeElement === lastElement) {
                    e.preventDefault();
                    (firstElement as HTMLElement).focus();
                }
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, currentIndex, onClose, showNext, showPrev]);

    if (!isOpen || !mounted) return null;

    return createPortal(
        <AnimatePresence>
            <motion.div
                ref={modalRef}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[10000] flex items-center justify-center p-4"
                style={{
                    background:
                        'radial-gradient(ellipse at center, rgba(30,25,22,0.92) 0%, rgba(10,8,6,0.97) 100%)',
                    backdropFilter: 'blur(30px) saturate(1.2)',
                }}
                role="dialog"
                aria-modal="true"
                aria-label={t('a11y.galleryViewer')}
            >
                {/* Ambient rose-gold glow behind image */}
                <motion.div
                    key={`glow-${currentIndex}`}
                    className="absolute inset-0 pointer-events-none"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 0.4 }}
                    transition={{ duration: 1.2 }}
                    style={{
                        background:
                            'radial-gradient(ellipse at 50% 50%, rgba(201,168,154,0.2) 0%, rgba(178,155,137,0.08) 40%, transparent 70%)',
                    }}
                />

                {/* Subtle animated particle field */}
                <div className="photo-fx-sparkles absolute inset-0 pointer-events-none opacity-30" />

                {/* Close Button — luxury styled */}
                <button
                    ref={closeButtonRef}
                    onClick={onClose}
                    className="absolute top-6 right-6 z-20 p-3 rounded-full transition-all duration-300 group/close"
                    style={{
                        background: 'rgba(178,155,137,0.15)',
                        border: '1px solid rgba(178,155,137,0.25)',
                        backdropFilter: 'blur(12px)',
                    }}
                    aria-label={t('a11y.closeGallery')}
                >
                    <X
                        size={28}
                        className="text-white/80 group-hover/close:text-white group-hover/close:rotate-90 transition-all duration-300"
                    />
                </button>

                {/* Navigation Buttons — warm glass morphism */}
                <button
                    onClick={(e) => {
                        e.stopPropagation();
                        showPrev();
                    }}
                    className="absolute left-4 md:left-8 z-20 p-3.5 rounded-full transition-all duration-300 hidden sm:flex items-center justify-center group/nav hover:scale-110"
                    style={{
                        background: 'rgba(178,155,137,0.12)',
                        border: '1px solid rgba(178,155,137,0.2)',
                        backdropFilter: 'blur(16px)',
                        boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
                    }}
                >
                    <ChevronLeft
                        size={36}
                        className="text-white/70 group-hover/nav:text-white transition-colors"
                    />
                </button>
                <button
                    onClick={(e) => {
                        e.stopPropagation();
                        showNext();
                    }}
                    className="absolute right-4 md:right-8 z-20 p-3.5 rounded-full transition-all duration-300 hidden sm:flex items-center justify-center group/nav hover:scale-110"
                    style={{
                        background: 'rgba(178,155,137,0.12)',
                        border: '1px solid rgba(178,155,137,0.2)',
                        backdropFilter: 'blur(16px)',
                        boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
                    }}
                >
                    <ChevronRight
                        size={36}
                        className="text-white/70 group-hover/nav:text-white transition-colors"
                    />
                </button>

                {/* Main Image — with luxury frame and effects */}
                <div className="relative w-full h-full flex items-center justify-center pointer-events-none">
                    <AnimatePresence custom={direction}>
                        <motion.div
                            key={currentIndex}
                            custom={direction}
                            initial={{
                                opacity: 0,
                                x: direction > 0 ? 200 : -200,
                                scale: 0.85,
                                filter: 'blur(8px)',
                            }}
                            animate={{
                                opacity: 1,
                                x: 0,
                                scale: 1,
                                filter: 'blur(0px)',
                            }}
                            exit={{
                                opacity: 0,
                                x: direction > 0 ? -200 : 200,
                                scale: 0.9,
                                filter: 'blur(6px)',
                            }}
                            transition={{
                                type: 'spring',
                                stiffness: 260,
                                damping: 28,
                                opacity: { duration: 0.25 },
                                filter: { duration: 0.3 },
                            }}
                            drag="x"
                            dragConstraints={{ left: 0, right: 0 }}
                            dragElastic={0.15}
                            onDragEnd={handleDragEnd}
                            className="relative pointer-events-auto select-none cursor-grab active:cursor-grabbing"
                        >
                            {/* Conic border frame around image */}
                            <div
                                className="photo-fx-conic-border absolute -inset-[3px] rounded-2xl pointer-events-none z-10"
                                style={{ opacity: 0.6 }}
                            />

                            {/* The image */}
                            {sharedLayoutPrefix ? (
                                <SharedElement
                                    layoutId={`${sharedLayoutPrefix}-${currentIndex}`}
                                    className="max-w-full max-h-[85vh]"
                                >
                                    <Image
                                        src={images[currentIndex]}
                                        alt={t('gallery.imageAlt', { index: currentIndex + 1 })}
                                        className="max-w-full max-h-[85vh] object-contain rounded-xl"
                                        style={{
                                            boxShadow:
                                                '0 30px 80px -20px rgba(0,0,0,0.6), 0 0 60px -10px rgba(178,155,137,0.2)',
                                        }}
                                        width={1200}
                                        height={900}
                                        priority
                                        unoptimized
                                    />
                                </SharedElement>
                            ) : (
                                <Image
                                    src={images[currentIndex]}
                                    alt={t('gallery.imageAlt', { index: currentIndex + 1 })}
                                    className="max-w-full max-h-[85vh] object-contain rounded-xl"
                                    style={{
                                        boxShadow:
                                            '0 30px 80px -20px rgba(0,0,0,0.6), 0 0 60px -10px rgba(178,155,137,0.2)',
                                    }}
                                    width={1200}
                                    height={900}
                                    priority
                                    unoptimized
                                />
                            )}

                            {/* Warm cinematic vignette overlay */}
                            <div
                                className="absolute inset-0 rounded-xl pointer-events-none"
                                style={{
                                    background:
                                        'radial-gradient(ellipse at center, transparent 60%, rgba(138,117,104,0.15) 100%)',
                                }}
                            />

                            {/* Diamond shimmer on image change */}
                            <motion.div
                                key={`shimmer-${currentIndex}`}
                                className="absolute inset-0 rounded-xl pointer-events-none overflow-hidden"
                                initial={{ opacity: 1 }}
                                animate={{ opacity: 0 }}
                                transition={{ duration: 1.5, delay: 0.3 }}
                            >
                                <div
                                    className="absolute inset-0"
                                    style={{
                                        background:
                                            'linear-gradient(105deg, transparent 30%, rgba(255,255,255,0.08) 38%, rgba(200,168,130,0.12) 42%, rgba(255,255,255,0.3) 46%, rgba(201,168,154,0.15) 50%, rgba(255,255,255,0.3) 54%, rgba(200,168,130,0.12) 58%, rgba(255,255,255,0.08) 62%, transparent 70%)',
                                        animation: 'photoFxDiamondSweep 1.4s ease-in-out forwards',
                                    }}
                                />
                            </motion.div>
                        </motion.div>
                    </AnimatePresence>
                </div>

                {/* Mobile Navigation Helpers (Touch areas) */}
                <div
                    className="absolute inset-y-0 left-0 w-1/4 z-10 sm:hidden active:bg-white/5"
                    onClick={showPrev}
                    aria-label={t('a11y.previousImage')}
                />
                <div
                    className="absolute inset-y-0 right-0 w-1/4 z-10 sm:hidden active:bg-white/5"
                    onClick={showNext}
                    aria-label={t('a11y.nextImage')}
                />

                {/* Counter — luxury pill with gold accent */}
                <motion.div
                    className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-3 px-5 py-2.5 rounded-full"
                    style={{
                        background: 'rgba(178,155,137,0.12)',
                        border: '1px solid rgba(178,155,137,0.25)',
                        backdropFilter: 'blur(16px)',
                        boxShadow: '0 8px 32px rgba(0,0,0,0.2)',
                    }}
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.3, duration: 0.5 }}
                >
                    <span className="text-white/50 text-xs font-medium tracking-[0.2em] uppercase">
                        {t('gallery.counterLabel')}
                    </span>
                    <div className="w-px h-4 bg-primary/30" />
                    <span className="text-white/90 font-medium tracking-widest text-sm">
                        {currentIndex + 1} <span className="text-primary/60 mx-0.5">/</span>{' '}
                        {images.length}
                    </span>
                </motion.div>
            </motion.div>
        </AnimatePresence>,
        document.body
    );
};
